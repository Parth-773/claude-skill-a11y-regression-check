#!/usr/bin/env node
// Repo profile for the a11y-regression-check skill.
//
//   node profile.mjs check                 is there a saved profile, and does it still match the repo?
//   node profile.mjs detect [--app <dir>]  print what the repo looks like now (JSON), write nothing
//   node profile.mjs discover [--app <dir>] candidate project conventions (localization, sr-only, focus, announcer, helpers)
//   node profile.mjs save   [--app <dir>]...  detect and write .claude/a11y-regression-check.json,
//                                          keeping every field a person filled in (project, notes,
//                                          confirmed base branch, chosen apps)
//
// --app may repeat; it takes an app folder or its package.json. Without --app, `save` keeps the
// apps already in the profile, or uses every Angular app found when there is only one.
// Run from anywhere inside the repository. Exit codes:
//   0 ok / profile fresh, 1 usage, 2 environment problem,
//   4 no profile yet, 5 profile stale (re-run save), 6 several Angular apps found: pass --app.

import fs from 'node:fs';
import path from 'node:path';
import {
  requireNode18, findRepoRoot, findAngularApps, describeApp, detectUiLibraries, detectBaseBranch,
  remoteHost, readProfile, writeProfile, profilePath, sha1, toPosix, loadKnowledge, SCHEMA_VERSION, PROFILE_REL, refExistsIn,
} from './lib/common.mjs';

requireNode18();

const USAGE = 'usage: profile.mjs check | discover [--app <dir>] | detect [--app <dir>]... | save [--app <dir>]... [--base <branch>]';
const argv = process.argv.slice(2);
const cmd = argv[0];
const appArgs = [];
let baseArg = null;
for (let i = 1; i < argv.length; i++) {
  if (argv[i] === '--app' && argv[i + 1]) appArgs.push(argv[++i]);
  else if (argv[i] === '--base' && argv[i + 1]) baseArg = argv[++i];
  else { console.error(`Unknown argument ${argv[i]}\n${USAGE}`); process.exit(1); }
}
if (!['check', 'detect', 'save', 'discover'].includes(cmd)) { console.error(USAGE); process.exit(1); }

const repoRoot = findRepoRoot();
const knowledge = loadKnowledge();
const refExists = ref => refExistsIn(repoRoot, ref);
const PROFILE_POSIX = PROFILE_REL.split(path.sep).join('/');

// Compact view of a profile: everything a run needs, without fingerprints and empty fields.
function printSummary(p) {
  const b = p.repo?.baseBranch ?? {};
  console.log(`repo: ${p.repo?.name}  remote: ${p.repo?.remote}  base: ${b.ref ?? '?'}${b.confirmed ? '' : ' (UNCONFIRMED)'}`);
  if (p.repo?.instructionFiles?.length) console.log(`instruction files: ${p.repo.instructionFiles.join(', ')}`);
  for (const a of p.apps ?? []) {
    console.log(`app: ${a.root}  angular ${a.angularVersion?.installed ?? a.angularVersion?.declared}  scope: ${(a.sourceRootsOverride ?? a.sourceRoots).join(', ')}  node_modules: ${a.nodeModulesInstalled ? 'yes' : 'NO'}`);
    console.log(`  commands: lint=${a.commands?.lint ?? '-'} test=${a.commands?.test ?? '-'}`);
    for (const l of a.libraries ?? []) {
      if (l.kind === 'dom-widget' && !l.knowledge) continue;
      const k = l.knowledge ? ` knowledge=${l.knowledge}` : '';
      const n = l.notes?.length ? ` notes(${l.notesVerifiedFor ?? '?'}): ${l.notes.join(' | ')}` : '';
      console.log(`  - ${l.name}@${l.installed ?? `${l.declared} (not installed)`} [${l.kind}]${k}${n}`);
    }
    const widgets = (a.libraries ?? []).filter(l => l.kind === 'dom-widget' && !l.knowledge).map(l => l.name);
    if (widgets.length) console.log(`  dom widgets: ${widgets.join(', ')}`);
  }
  console.log('project: ' + JSON.stringify(p.project ?? null, null, 2));
}

function resolveAppDir(arg) {
  let p = path.resolve(arg);
  if (!fs.existsSync(p)) p = path.resolve(repoRoot, arg);
  if (!fs.existsSync(p)) { console.error(`--app ${arg}: not found`); process.exit(1); }
  if (fs.statSync(p).isFile()) p = path.dirname(p);
  if (!fs.existsSync(path.join(p, 'package.json'))) { console.error(`--app ${arg}: no package.json there`); process.exit(1); }
  return p;
}

function fingerprint(appDir, libs) {
  return {
    packageJsonSha1: sha1(path.join(appDir, 'package.json')),
    installed: Object.fromEntries(libs.map(l => [l.name, l.installed])),
  };
}

function buildApps(appDirs) {
  return appDirs.map(dir => {
    const app = describeApp(repoRoot, dir);
    const libraries = detectUiLibraries(dir, knowledge);
    return { ...app, libraries, fingerprint: fingerprint(dir, libraries) };
  });
}

function detectedAppDirs() {
  return findAngularApps(repoRoot).map(a => path.resolve(repoRoot, a.root));
}

function versionWarnings(apps) {
  const out = [];
  for (const a of apps) {
    const unknown = [];
    const notInstalled = [];
    if (!a.nodeModulesInstalled) out.push(`${a.root}/node_modules is missing - run npm install there; until then library lookups are unavailable and knowledge files apply unverified`);
    for (const l of a.libraries) {
      if (l.verifiedVersion && l.installed && l.installed !== l.verifiedVersion) {
        out.push(`${l.name}: installed ${l.installed}, skill knowledge (${l.knowledge}) verified against ${l.verifiedVersion} - confirm each limit in the typings before relying on it`);
      }
      if (!l.installed && a.nodeModulesInstalled) notInstalled.push(l.name);
      if (!l.knowledge && !l.notes?.length && l.kind !== 'dom-widget') unknown.push(l.name);
    }
    if (notInstalled.length) out.push(`declared but not installed in ${a.root}/node_modules: ${notInstalled.join(', ')}`);
    if (unknown.length) out.push(`no skill knowledge or profile notes for: ${unknown.join(', ')} - use references/libraries/_unknown-library.md only when a change uses one of them`);
  }
  return out;
}

if (cmd === 'detect') {
  const dirs = appArgs.length ? appArgs.map(resolveAppDir) : detectedAppDirs();
  const apps = buildApps(dirs);
  console.log(JSON.stringify({
    repoRoot: toPosix(repoRoot),
    profileFile: PROFILE_REL.split(path.sep).join('/'),
    profileExists: fs.existsSync(profilePath(repoRoot)),
    baseBranch: detectBaseBranch(repoRoot),
    remote: remoteHost(repoRoot),
    instructionFiles: findInstructionFiles(),
    apps,
    warnings: versionWarnings(apps),
  }, null, 2));
  process.exit(apps.length ? 0 : 2);
}

function findInstructionFiles() {
  const found = [];
  for (const f of ['AGENTS.md', 'CLAUDE.md', '.github/copilot-instructions.md', '.github/pull_request_template.md', '.github/PULL_REQUEST_TEMPLATE.md']) {
    if (fs.existsSync(path.join(repoRoot, f))) found.push(f);
  }
  const instrDir = path.join(repoRoot, '.github', 'instructions');
  if (fs.existsSync(instrDir)) found.push('.github/instructions/*.md');
  return found;
}

if (cmd === 'discover') {
  // Candidate values for the profile's "project" block, so a person (or Claude) can confirm them.
  const dirs = appArgs.length ? appArgs.map(resolveAppDir) : (readProfile(repoRoot)?.apps ?? []).map(a => path.resolve(repoRoot, a.root));
  const appDirs = dirs.length ? dirs : detectedAppDirs();
  const roots = appDirs.flatMap(d => describeApp(repoRoot, d).sourceRoots.map(r => path.resolve(repoRoot, r)));
  const files = [];
  const walk = dir => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!['node_modules', 'assets', 'dist', '.angular'].includes(e.name)) walk(p); }
      else if (/\.(ts|html|scss|css)$/.test(e.name) && !e.name.endsWith('.spec.ts')) files.push(p);
    }
  };
  roots.forEach(walk);
  const probes = {
    localization: { getLocalizationString: /getLocalizationString\(/, ngxTranslate: /TranslateService|\|\s*translate\b/, transloco: /transloco/i, i18next: /i18next|\|\s*i18next/, angularLocalize: /\$localize`|i18n=/ },
    announcer: { LiveAnnouncer: /LiveAnnouncer/, cdkAriaLive: /cdkAriaLive/, ariaLiveAttr: /aria-live=/, roleStatusOrAlert: /role="(status|alert)"/ },
    srOnlyDefinitions: { srOnly: /^\s*\.sr-only\s*[,{]/m, visuallyHidden: /^\s*\.visually-hidden\s*[,{]/m, cdkVisuallyHidden: /a11y-visually-hidden|cdk-visually-hidden/ },
    focusStyles: { focusVisible: /:focus-visible/, outlineNone: /outline\s*:\s*(none|0)\b/, a11yMixin: /@mixin\s+[\w-]*focus[\w-]*/ },
    focusUtilities: { FocusMonitor: /FocusMonitor/, cdkTrapFocus: /cdkTrapFocus/, FocusKeyManager: /(Focus|ActiveDescendant|List)KeyManager/, afterNextRender: /afterNextRender/ },
    titleService: { Title: /\bTitle\b.*@angular\/platform-browser|setTitle\(/, TitleStrategy: /TitleStrategy/ },
  };
  const hitsByProbe = new Map();
  for (const f of files) {
    let t; try { t = fs.readFileSync(f, 'utf8'); } catch { continue; }
    for (const [group, pats] of Object.entries(probes)) {
      for (const [label, re] of Object.entries(pats)) {
        if (!re.test(t)) continue;
        const k = `${group}.${label}`;
        if (!hitsByProbe.has(k)) hitsByProbe.set(k, []);
        hitsByProbe.get(k).push(toPosix(path.relative(repoRoot, f)));
      }
    }
  }
  const result = {};
  for (const [group, pats] of Object.entries(probes)) {
    result[group] = {};
    for (const label of Object.keys(pats)) {
      const hits = hitsByProbe.get(`${group}.${label}`) ?? [];
      result[group][label] = { files: hits.length, examples: hits.slice(0, 3) };
    }
  }
  const helperFiles = files
    .filter(f => /(a11y|accessib|focus|keyboard|announcer|aria-)[\w.-]*\.(ts|scss)$/i.test(path.basename(f)))
    .map(f => toPosix(path.relative(repoRoot, f)));
  console.log(JSON.stringify({ sourceFilesScanned: files.length, ...result, candidateSharedA11yHelpers: helperFiles.slice(0, 25), candidateCount: helperFiles.length }, null, 2));
  process.exit(0);
}

if (cmd === 'check') {
  const profile = readProfile(repoRoot);
  if (!profile) {
    console.log(`NO PROFILE: ${PROFILE_POSIX} does not exist in ${toPosix(repoRoot)}. First run: follow SKILL.md Step 0.`);
    process.exit(4);
  }
  const problems = [];
  if (profile.schemaVersion !== SCHEMA_VERSION) problems.push(`schemaVersion ${profile.schemaVersion} != ${SCHEMA_VERSION}`);
  for (const app of profile.apps ?? []) {
    const dir = path.resolve(repoRoot, app.root);
    if (!fs.existsSync(path.join(dir, 'package.json'))) { problems.push(`${app.root}/package.json no longer exists`); continue; }
    const libs = detectUiLibraries(dir, knowledge);
    const now = fingerprint(dir, libs);
    if (now.packageJsonSha1 !== app.fingerprint?.packageJsonSha1) problems.push(`${app.packageJson} changed since the profile was saved`);
    const before = app.fingerprint?.installed ?? {};
    for (const [name, v] of Object.entries(now.installed)) {
      if (!(name in before)) problems.push(`new UI library ${name}@${v ?? 'not installed'}`);
      else if (before[name] !== v) problems.push(`${name} installed version ${before[name]} -> ${v}`);
    }
    for (const name of Object.keys(before)) if (!(name in now.installed)) problems.push(`UI library ${name} removed`);
  }
  if (problems.length) {
    console.log('PROFILE STALE - run `profile.mjs save` (it keeps the fields people filled in):');
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(5);
  }
  console.log(`PROFILE OK: ${PROFILE_POSIX} (updated ${profile.updatedAt})`);
  for (const w of versionWarnings(profile.apps ?? [])) console.log(`WARNING: ${w}`);
  printSummary(profile);
  process.exit(0);
}

// save
const existing = readProfile(repoRoot);
let dirs;
if (appArgs.length) dirs = appArgs.map(resolveAppDir);
else if (existing?.apps?.length) dirs = existing.apps.map(a => path.resolve(repoRoot, a.root)).filter(d => fs.existsSync(path.join(d, 'package.json')));
else {
  dirs = detectedAppDirs();
  if (dirs.length > 1) {
    console.log('SEVERAL ANGULAR APPS - ask the developer which to profile, then re-run with --app for each:');
    for (const d of dirs) console.log(`  --app "${toPosix(path.relative(repoRoot, d))}"`);
    process.exit(6);
  }
}
if (!dirs.length) {
  console.log('NO ANGULAR APP FOUND (no package.json with @angular/core within 5 levels). Ask the developer for the path and re-run with --app <dir>.');
  process.exit(2);
}

const apps = buildApps(dirs).map(app => {
  const prev = existing?.apps?.find(a => a.root === app.root);
  if (!prev) return app;
  // Keep human-entered notes per library.
  for (const lib of app.libraries) {
    const old = prev.libraries?.find(l => l.name === lib.name);
    if (old?.notes?.length) lib.notes = old.notes;
    if (old?.notesVerifiedFor) lib.notesVerifiedFor = old.notesVerifiedFor;
  }
  if (prev.sourceRootsOverride) app.sourceRootsOverride = prev.sourceRootsOverride;
  return app;
});

const detectedBase = detectBaseBranch(repoRoot);
const base = baseArg
  ? { name: baseArg, ref: refExists(`refs/remotes/origin/${baseArg}`) ? `origin/${baseArg}` : baseArg, source: 'developer', confirmed: true }
  : existing?.repo?.baseBranch?.confirmed
    ? existing.repo.baseBranch
    : { ...detectedBase, confirmed: detectedBase.source === 'origin has it' || detectedBase.source === 'origin/HEAD' };

const now = new Date().toISOString();
const profile = {
  $comment: 'Written by the a11y-regression-check skill (scripts/profile.mjs). Safe to edit "project", "notes", "baseBranch". Commit it to share with the team.',
  schemaVersion: SCHEMA_VERSION,
  createdAt: existing?.createdAt ?? now,
  updatedAt: now,
  repo: {
    name: path.basename(repoRoot),
    remote: remoteHost(repoRoot),
    baseBranch: base,
    instructionFiles: findInstructionFiles(),
  },
  apps,
  project: existing?.project ?? {
    knowledge: null,
    localization: null,
    srOnlyClass: null,
    focusStyles: null,
    announcer: null,
    sharedA11yHelpers: [],
    precedents: [],
    notes: [],
  },
};
const file = writeProfile(repoRoot, profile);
console.log(`SAVED ${toPosix(path.relative(repoRoot, file))}`);
for (const w of versionWarnings(apps)) console.log(`WARNING: ${w}`);
if (!base.confirmed) console.log(`BASE BRANCH UNCONFIRMED: detected "${base.name}" (${base.source}). Confirm with the developer, then re-run save --base <branch>.`);
if (!existing) console.log('PROJECT BLOCK EMPTY: fill "project" as described in references/repo-profile.md.');
printSummary(profile);
