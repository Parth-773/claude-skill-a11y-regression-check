#!/usr/bin/env node
// Look up an Angular UI library component's real API (selectors, inputs incl. inherited, outputs)
// from the compiled typings in node_modules - works for any Angular library (SOL, Material, CDK,
// PrimeNG, ng-bootstrap, ngx-bootstrap, NICE internal libraries, ...). When the package ships a
// SOL-style ai-toolkit manifest, its accessibility block (role, keyboard model, documented
// violations, anti-patterns) is printed too.
//
//   node lib-lookup.mjs sol-dropdown              exact selector / attribute / class name
//   node lib-lookup.mjs matTooltip                attribute selectors work without brackets
//   node lib-lookup.mjs p-dialog --pkg primeng    restrict to one package (comma-separate several)
//   node lib-lookup.mjs --find aria-label         search selectors, input names, manifest a11y text
//   node lib-lookup.mjs --list [--pkg <name>]     list selectors per package
//   node lib-lookup.mjs sol-grid --docs           also print long-form docs / README a11y lines
//
// Packages searched: --pkg, else the UI libraries in the repo profile
// (.claude/a11y-regression-check.json), else the ones detected in the app's package.json.
// --app <dir> picks the Angular app (folder holding package.json/node_modules).
// Read-only. Exit codes: 0 ok, 1 usage, 2 nothing installed / unreadable, 3 no match.

import fs from 'node:fs';
import path from 'node:path';
import {
  requireNode18, findRepoRoot, findAngularApps, readProfile, detectUiLibraries, readJsonSafe,
  listDts, loadKnowledge, knowledgeFor, toPosix,
} from './lib/common.mjs';

requireNode18();

const USAGE = 'usage: lib-lookup.mjs <selector|attribute|class> [--pkg a,b] [--app dir] [--docs] | --find <text> | --list';
const argv = process.argv.slice(2);
const opt = { pkg: null, app: null, find: null, list: false, docs: false };
const positional = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--pkg') opt.pkg = argv[++i];
  else if (a === '--app') opt.app = argv[++i];
  else if (a === '--find') opt.find = argv[++i];
  else if (a === '--list') opt.list = true;
  else if (a === '--docs') opt.docs = true;
  else if (a.startsWith('--')) { console.error(`Unknown flag ${a}\n${USAGE}`); process.exit(1); }
  else positional.push(a);
}
if ((opt.find === undefined) || (argv.includes('--pkg') && !opt.pkg) || (argv.includes('--app') && !opt.app)) {
  console.error(USAGE); process.exit(1);
}
const query = positional[0];
if (!query && !opt.find && !opt.list) { console.error(USAGE); process.exit(1); }

// ---------------------------------------------------------------- resolve app + packages
const repoRoot = findRepoRoot();
const profile = readProfile(repoRoot);
const knowledge = loadKnowledge();

function resolveApp() {
  if (opt.app) {
    let p = path.resolve(opt.app);
    if (!fs.existsSync(p)) p = path.resolve(repoRoot, opt.app);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) p = path.dirname(p);
    return { dir: p, fromProfile: profile?.apps?.find(a => path.resolve(repoRoot, a.root) === p) };
  }
  const apps = profile?.apps ?? [];
  const cwd = path.resolve(process.cwd());
  const inside = apps.find(a => cwd.startsWith(path.resolve(repoRoot, a.root)));
  if (inside || apps[0]) { const a = inside ?? apps[0]; return { dir: path.resolve(repoRoot, a.root), fromProfile: a }; }
  const found = findAngularApps(repoRoot);
  if (found.length) return { dir: path.resolve(repoRoot, found[0].root), fromProfile: null };
  return { dir: cwd, fromProfile: null };
}
const app = resolveApp();
const nm = path.join(app.dir, 'node_modules');
if (!fs.existsSync(nm)) {
  console.error(`No node_modules in ${toPosix(app.dir)}. Run npm install there (or pass --app <dir>), or read the library's docs instead.`);
  process.exit(2);
}

let libs;
if (opt.pkg) libs = opt.pkg.split(',').map(s => s.trim()).filter(Boolean).map(name => ({ name }));
else libs = (app.fromProfile?.libraries ?? detectUiLibraries(app.dir, knowledge)).filter(l => l.kind === 'component-library' || l.kind === 'directive-library');

// ---------------------------------------------------------------- typings parser
// Split the generic arguments of `ɵɵComponentDeclaration<...>` at top-level commas.
function splitGenericArgs(text, start) {
  const args = [];
  let depth = 0, cur = '', quote = null;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (quote) { cur += ch; if (ch === quote && text[i - 1] !== '\\') quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if ('<{[('.includes(ch)) depth++;
    if ('>}])'.includes(ch)) {
      if (depth === 0) { args.push(cur.trim()); return args; }
      depth--;
    }
    if (ch === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  return args;
}

// `{ "a": { "alias": "x"; "required": true; }; "b": "b"; }` -> [{prop, alias, required, signal}]
function parseIoMap(text) {
  if (!text || !text.startsWith('{')) return [];
  const body = text.slice(1, text.lastIndexOf('}'));
  const out = [];
  let depth = 0, cur = '', quote = null;
  const flush = () => {
    const m = cur.trim().match(/^"([^"]+)"\s*:\s*([\s\S]+)$/);
    if (m) {
      const v = m[2].trim();
      if (v.startsWith('"')) out.push({ prop: m[1], alias: v.replace(/"/g, ''), required: false, signal: false });
      else {
        out.push({
          prop: m[1],
          alias: v.match(/"alias"\s*:\s*"([^"]+)"/)?.[1] ?? m[1],
          required: /"required"\s*:\s*true/.test(v),
          signal: /"isSignal"\s*:\s*true/.test(v),
        });
      }
    }
    cur = '';
  };
  for (const ch of body) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"') { quote = ch; cur += ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (ch === ';' && depth === 0) { flush(); continue; }
    cur += ch;
  }
  flush();
  return out;
}

function stripGenerics(s) {
  let prev;
  do { prev = s; s = s.replace(/<[^<>]*>/g, ''); } while (s !== prev);
  return s;
}

const indexCache = new Map();
function indexPackage(name) {
  if (indexCache.has(name)) return indexCache.get(name);
  const dir = path.join(nm, ...name.split('/'));
  const pkgJson = readJsonSafe(path.join(dir, 'package.json'));
  const idx = { name, dir, version: pkgJson?.version ?? null, installed: !!pkgJson, decls: [], bases: new Map(), byClass: new Map() };
  indexCache.set(name, idx);
  if (!pkgJson) return idx;
  for (const file of listDts(dir)) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
    if (!text.includes('Declaration<') && !text.includes(' extends ')) continue;
    for (const m of text.matchAll(/declare (?:abstract )?class (\w+)([^{]*)\{/g)) {
      const ext = stripGenerics(m[2]).match(/extends\s+([\w.]+)/);
      if (ext) idx.bases.set(m[1], ext[1].split('.').pop());
    }
    for (const m of text.matchAll(/ɵɵ(Component|Directive)Declaration</g)) {
      const args = splitGenericArgs(text, m.index + m[0].length);
      if (args.length < 5) continue;
      const className = args[0].replace(/<.*$/, '').trim();
      const selector = args[1].startsWith('"') ? args[1].slice(1, -1).replace(/\s+/g, ' ').trim() : null;
      const decl = {
        kind: m[1].toLowerCase(), className, selector,
        exportAs: args[2] === 'never' ? null : args[2],
        inputs: parseIoMap(args[3]), outputs: parseIoMap(args[4]),
        file: toPosix(path.relative(dir, file)),
      };
      if (!idx.byClass.has(className)) idx.byClass.set(className, decl);
      if (selector) idx.decls.push(decl);
    }
  }
  return idx;
}

// Inherited inputs: follow `extends` within the package (and across indexed packages).
function inherited(idx, className) {
  const chain = [];
  const seen = new Set([className]);
  for (let base = idx.bases.get(className); base && !seen.has(base); base = idx.bases.get(base)) {
    seen.add(base);
    const d = idx.byClass.get(base) ?? [...indexCache.values()].map(i => i.byClass.get(base)).find(Boolean);
    if (d) chain.push({ from: base, inputs: d.inputs, outputs: d.outputs });
  }
  return chain;
}

// ---------------------------------------------------------------- SOL-style manifest (optional)
function loadManifest(idx) {
  if (idx.manifest !== undefined) return idx.manifest;
  const f = path.join(idx.dir, 'ai-toolkit', 'component-manifest.json');
  const j = fs.existsSync(f) ? readJsonSafe(f) : null;
  idx.manifest = Array.isArray(j?.components) ? j.components : null;
  return idx.manifest;
}
function manifestEntry(idx, selector) {
  const comps = loadManifest(idx);
  if (!comps || !selector) return null;
  const parts = selector.split(',').map(s => s.trim());
  return comps.find(c => c.selector.split(',').map(s => s.trim()).some(s => parts.includes(s))) ?? null;
}

// ---------------------------------------------------------------- matching
const A11Y_YES = /^aria|label$|labelledby|describ|^errorMessage$|^required$|^role$|title$|^tabindex$|^alt$|heading|announce|focus|^live|expanded$|^pressed$|^modal$|^(sol|mat|ngb|p)?tooltip$|helptext$/i;
const A11Y_NO = /^options|template|placement|position|delay|class$|style|icon|scopekey/i;
const A11Y = { test: n => A11Y_YES.test(n) && !A11Y_NO.test(n) };
const tokens = sel => (sel.match(/[a-zA-Z][\w-]*/g) ?? []).filter(t => t !== 'not');

function matches(decl, q) {
  const ql = q.replace(/^\[|\]$/g, '').toLowerCase();
  const sels = decl.selector.split(',').map(s => s.trim().toLowerCase());
  if (sels.includes(q.toLowerCase()) || decl.className.toLowerCase() === ql) return 2;
  if (tokens(decl.selector).some(t => t.toLowerCase() === ql)) return 2;
  if (`${decl.selector} ${decl.className}`.toLowerCase().includes(ql)) return 1;
  return 0;
}

// ---------------------------------------------------------------- output
function versionNote(idx) {
  const k = knowledgeFor(idx.name, knowledge);
  if (!k) {
    const notes = app.fromProfile?.libraries?.find(l => l.name === idx.name)?.notes ?? [];
    return notes.length ? `profile notes: ${notes.length} (see .claude/a11y-regression-check.json)` : 'no skill knowledge file - see references/libraries/_unknown-library.md';
  }
  if (k.verifiedVersion && idx.version && k.verifiedVersion !== idx.version) {
    return `knowledge: ${k.file}  ** VERSION WARNING: verified against ${k.verifiedVersion}, installed ${idx.version} - confirm each limit in these typings before relying on it **`;
  }
  return `knowledge: ${k.file}${k.verifiedVersion ? ` (verified ${k.verifiedVersion})` : ''}`;
}

function fmtInput(i) { return `${i.alias}${i.required ? '!' : ''}${i.signal ? '()' : ''}`; }

function printDecl(idx, d) {
  console.log('='.repeat(78));
  console.log(`${d.selector}  (${d.kind} ${d.className})  ${idx.name}@${idx.version}  ${d.file}`);
  console.log(versionNote(idx));
  console.log('='.repeat(78));
  const inh = inherited(idx, d.className);
  const all = [...d.inputs, ...inh.flatMap(h => h.inputs)];
  const a11y = [...new Set(all.filter(i => A11Y.test(i.alias)).map(fmtInput))];
  console.log('A11y-relevant inputs (bind these instead of raw [attr.aria-*] on the host):');
  console.log('  ' + (a11y.join(', ') || '(none - raw ARIA on the host is probably NOT forwarded to the inner element; check the fesm bundle or ASK)'));
  console.log('Inputs:  ' + (d.inputs.map(fmtInput).join(', ') || '(none)'));
  for (const h of inh) {
    console.log(`  inherited from ${h.from}: ${h.inputs.map(fmtInput).join(', ') || '(none)'}`);
  }
  console.log('Outputs: ' + ([...d.outputs, ...inh.flatMap(h => h.outputs)].map(o => o.alias).join(', ') || '(none)'));
  if (d.exportAs) console.log(`exportAs: ${d.exportAs}`);
  console.log('(! = required, () = signal input)');
  const m = manifestEntry(idx, d.selector);
  if (m) printManifest(idx, m, all);
  if (opt.docs) printDocs(idx, m);
  console.log('');
}

function line(title, v) {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return;
  console.log(`${title}: ${Array.isArray(v) ? v.join('; ') : v}`);
}

function printManifest(idx, c, dtsInputs) {
  console.log(`\n--- ${idx.name} ai-toolkit manifest (hand-curated; may lag the typings - an input exists if EITHER lists it) ---`);
  const a = c.accessibility;
  if (a) {
    line('Role', a.role);
    line('Supports aria-label', a.supportsAriaLabel);
    line('Supports aria-describedby', a.supportsAriaDescribedBy);
    line('Required context', a.requiredContext);
    line('Focus management', a.focusManagement);
    line('Screen reader notes', a.screenReaderNotes);
    line('WCAG', a.wcagCriteria);
    if (a.keyboardInteractions?.length) { console.log('Keyboard:'); for (const k of a.keyboardInteractions) console.log(`  - ${k.key}: ${k.action}`); }
    if (a.commonViolations?.length) { console.log('Documented violations:'); for (const v of a.commonViolations) console.log(`  - ${v.issue}  =>  ${v.fix}`); }
    if (a.supportsAriaLabel === false && dtsInputs.some(i => i.alias === 'ariaLabel')) console.log('NOTE: manifest says supportsAriaLabel=false but the typings have [ariaLabel] - trust the typings.');
  }
  for (const i of (c.inputs ?? []).filter(i => i.accessibilityImpact)) console.log(`  [${i.name}] impact: ${i.accessibilityImpact}`);
  if (c.slots?.length) { console.log('Slots:'); for (const s of c.slots) console.log(`  - ${s.name}${s.required ? ' (required)' : ''}: ${s.accessibilityRequirements ?? s.description ?? ''}`); }
  if (c.antiPatterns?.length) {
    console.log('Anti-patterns:');
    for (const p of c.antiPatterns) {
      console.log(`  - ${p.description}${p.reason ? ` - ${p.reason}` : ''}`);
      if (p.wrongCode) console.log(`      wrong: ${p.wrongCode.replace(/\s+/g, ' ')}`);
      if (p.rightCode) console.log(`      right: ${p.rightCode.replace(/\s+/g, ' ')}`);
    }
  }
}

function printDocs(idx, manifest) {
  const kf = path.join(idx.dir, 'ai-toolkit', 'sol-knowledge.json');
  if (manifest && fs.existsSync(kf)) {
    const entry = readJsonSafe(kf)?.components?.[manifest.id];
    if (entry) {
      console.log('\n--- docs: overview ---\n' + (entry.overview?.content ?? JSON.stringify(entry.overview ?? '')));
      console.log('\n--- docs: api ---\n' + (entry.api?.content ?? JSON.stringify(entry.api ?? '')));
      return;
    }
  }
  const readme = path.join(idx.dir, 'README.md');
  if (!fs.existsSync(readme)) { console.log('\n(no long-form docs shipped in the package)'); return; }
  const lines = fs.readFileSync(readme, 'utf8').split(/\r?\n/);
  const hits = [];
  lines.forEach((l, i) => { if (/accessib|aria-|a11y|screen reader|keyboard/i.test(l)) hits.push(i); });
  if (!hits.length) { console.log('\n(README has no accessibility notes - check the library\'s online docs for this version, or ASK)'); return; }
  console.log(`\n--- README a11y lines (${idx.name}) ---`);
  for (const i of hits.slice(0, 15)) console.log(`  ${i + 1}: ${lines[i].trim().slice(0, 160)}`);
}

// ---------------------------------------------------------------- run
const indexes = libs.map(l => indexPackage(l.name));
const missing = indexes.filter(i => !i.installed).map(i => i.name);
if (missing.length) console.log(`(not installed, skipped: ${missing.join(', ')})`);
const live = indexes.filter(i => i.installed);
if (!live.length) { console.error('None of the requested packages is installed.'); process.exit(2); }

if (opt.list) {
  for (const idx of live) {
    console.log(`\n# ${idx.name}@${idx.version}  (${idx.decls.length} selectors)  ${versionNote(idx)}`);
    for (const d of idx.decls) console.log(`  ${d.kind === 'component' ? 'C' : 'D'} ${d.selector}`);
  }
  process.exit(0);
}

if (opt.find) {
  const t = opt.find.toLowerCase();
  let n = 0;
  for (const idx of live) {
    for (const d of idx.decls) {
      const hay = [d.selector, d.className, ...d.inputs.map(i => i.alias)].join(' ').toLowerCase();
      const man = manifestEntry(idx, d.selector);
      const manHay = man ? JSON.stringify([man.accessibility, man.antiPatterns]).toLowerCase() : '';
      if (hay.includes(t) || manHay.includes(t)) { console.log(`  ${idx.name}  ${d.selector}`); n++; }
    }
  }
  console.log(`${n} declaration(s) mention "${opt.find}".`);
  process.exit(0);
}

const scored = [];
for (const idx of live) for (const d of idx.decls) { const s = matches(d, query); if (s) scored.push({ idx, d, s }); }
const best = Math.max(0, ...scored.map(x => x.s));
const hits = scored.filter(x => x.s === best);
if (!hits.length) {
  console.error(`No component/directive matches "${query}" in: ${live.map(i => i.name).join(', ')}.`);
  console.error('Try --list or --find, or --pkg <name> for a package outside the profile. If it is a native element or app component, no library guidance applies.');
  process.exit(3);
}
if (best === 1 && hits.length > 4) {
  console.log(`${hits.length} partial matches - be more specific:`);
  for (const h of hits) console.log(`  ${h.idx.name}  ${h.d.selector}`);
  process.exit(0);
}
for (const h of hits) printDecl(h.idx, h.d);
