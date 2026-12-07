// Shared helpers for profile.mjs and lib-lookup.mjs. Read-only except writeProfile().
// Node 18+, no dependencies.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PROFILE_REL = path.join('.claude', 'a11y-regression-check.json');
export const SCHEMA_VERSION = 1;

export function requireNode18() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 18) {
    console.error(`Node 18+ is required (found ${process.versions.node}).`);
    process.exit(2);
  }
}

export function readJsonSafe(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

export function sha1(file) {
  try { return crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 12); } catch { return null; }
}

export const toPosix = p => p.split(path.sep).join('/');

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' }).trim();
  } catch { return null; }
}

/** Repository root: git top-level, else the nearest folder holding .git, else cwd. */
export function findRepoRoot(start = process.cwd()) {
  const top = git(['rev-parse', '--show-toplevel'], start);
  if (top) return path.resolve(top);
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(start);
    dir = parent;
  }
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.angular', 'bin', 'obj', 'packages', 'tmp', '.nx']);

/** Every package.json (max depth 5, outside node_modules) that depends on @angular/core. */
export function findAngularApps(repoRoot, maxDepth = 5) {
  const apps = [];
  const walk = (dir, depth) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    if (entries.some(e => e.isFile() && e.name === 'package.json')) {
      const pkg = readJsonSafe(path.join(dir, 'package.json'));
      const deps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
      if (deps['@angular/core']) apps.push(describeApp(repoRoot, dir, pkg));
    }
    if (depth >= maxDepth) return;
    for (const e of entries) {
      if (e.isDirectory() && !SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) walk(path.join(dir, e.name), depth + 1);
    }
  };
  walk(repoRoot, 0);
  return apps;
}

/** Describe one Angular app folder (the folder that holds package.json). */
export function describeApp(repoRoot, appDir, pkg = readJsonSafe(path.join(appDir, 'package.json'))) {
  const rel = p => toPosix(path.relative(repoRoot, p)) || '.';
  const angularJsonPath = ['angular.json', 'workspace.json', 'project.json'].map(f => path.join(appDir, f)).find(f => fs.existsSync(f));
  const ng = angularJsonPath ? readJsonSafe(angularJsonPath) : null;
  const sourceRoots = new Set();
  const prefixes = new Set();
  for (const proj of Object.values(ng?.projects ?? {})) {
    if (proj && typeof proj === 'object') {
      if (proj.sourceRoot) sourceRoots.add(rel(path.join(appDir, proj.sourceRoot)));
      if (proj.prefix) prefixes.add(proj.prefix);
    }
  }
  if (ng?.sourceRoot) sourceRoots.add(rel(path.join(appDir, ng.sourceRoot)));
  if (!sourceRoots.size && fs.existsSync(path.join(appDir, 'src'))) sourceRoots.add(rel(path.join(appDir, 'src')));
  const nm = path.join(appDir, 'node_modules');
  const installedCore = readJsonSafe(path.join(nm, '@angular', 'core', 'package.json'))?.version ?? null;
  const deps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
  const scripts = pkg?.scripts ?? {};
  return {
    root: rel(appDir),
    packageJson: rel(path.join(appDir, 'package.json')),
    angularJson: angularJsonPath ? rel(angularJsonPath) : null,
    sourceRoots: [...sourceRoots],
    selectorPrefixes: [...prefixes],
    angularVersion: { declared: deps['@angular/core'] ?? null, installed: installedCore },
    nodeModulesInstalled: fs.existsSync(nm),
    commands: {
      lint: scripts.lint ? 'npm run lint' : null,
      test: scripts.test ? 'npm run test' : null,
    },
  };
}

// ---------------------------------------------------------------------------
// Library knowledge files: references/libraries/*.md with a small frontmatter
//   key: sol-angular
//   packages: ["@niceltd/sol-angular"]
//   verified-version: 1.126.0
// ---------------------------------------------------------------------------

export function loadKnowledge() {
  const dir = path.join(SKILL_DIR, 'references', 'libraries');
  const out = [];
  let files = [];
  try { files = fs.readdirSync(dir).filter(f => f.endsWith('.md')); } catch { return out; }
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!m) continue;
    const meta = {};
    for (const ln of m[1].split(/\r?\n/)) {
      const kv = ln.match(/^([\w-]+):\s*(.*)$/);
      if (!kv) continue;
      let v = kv[2].trim();
      if (v === 'null' || v === '') v = null;
      else if (v.startsWith('[')) { try { v = JSON.parse(v); } catch { /* keep string */ } }
      meta[kv[1]] = v;
    }
    out.push({ file: `references/libraries/${f}`, key: meta.key ?? f.replace(/\.md$/, ''), packages: meta.packages ?? [], packagePrefixes: meta['package-prefixes'] ?? [], verifiedVersion: meta['verified-version'] ?? null });
  }
  return out;
}

export function knowledgeFor(pkgName, knowledge = loadKnowledge()) {
  return knowledge.find(k => k.packages.includes(pkgName) || k.packagePrefixes.some(p => pkgName.startsWith(p))) ?? null;
}

// Packages that peer on @angular/core but are framework pieces or non-UI utilities.
const NOT_UI = /^(@angular\/(core|common|compiler|compiler-cli|forms|router|platform-browser|platform-browser-dynamic|platform-server|animations|elements|localize|upgrade|service-worker|language-service|build|cli|ssr)|@angular-devkit\/|@ngrx\/|@ngx-translate\/|angular-i18next|ngx-moment|angular-user-idle|rxjs|zone\.js|tslib|@types\/|jasmine|karma|jest|eslint|typescript)/;

// Non-Angular packages that render UI the app must make accessible.
const DOM_WIDGETS = new Set(['echarts', 'chart.js', 'highcharts', 'tinymce', 'leaflet', 'tippy.js', 'nouislider', '@yaireo/tagify', 'cleave.js', 'overlayscrollbars', 'bootstrap', 'd3', 'plotly.js', 'ag-grid-community', 'ag-grid-enterprise', 'ag-charts-community', 'ag-charts-enterprise', 'gridstack', 'quill', 'ckeditor5']);

/** All .d.ts files of an installed package (skips nested node_modules). */
export function listDts(pkgDir, limit = 4000) {
  const out = [];
  const walk = dir => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (out.length >= limit) return;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!/^(node_modules|esm\d*|fesm\d*|bundles|_?__ivy_ngcc__)$/.test(e.name)) walk(p); }
      else if (e.name.endsWith('.d.ts')) out.push(p);
    }
  };
  walk(pkgDir);
  return out;
}

function countDeclarations(pkgDir) {
  let components = 0, directives = 0;
  for (const f of listDts(pkgDir)) {
    let t;
    try { t = fs.readFileSync(f, 'utf8'); } catch { continue; }
    components += (t.match(/ɵɵComponentDeclaration</g) ?? []).length;
    directives += (t.match(/ɵɵDirectiveDeclaration</g) ?? []).length;
  }
  return { components, directives };
}

/** UI libraries an app uses, with declared range, installed version and a11y sources. */
export function detectUiLibraries(appDir, knowledge = loadKnowledge()) {
  const pkg = readJsonSafe(path.join(appDir, 'package.json')) ?? {};
  const declared = { ...(pkg.devDependencies ?? {}), ...(pkg.dependencies ?? {}) };
  const nm = path.join(appDir, 'node_modules');
  const libs = [];
  for (const [name, range] of Object.entries(declared)) {
    if (NOT_UI.test(name)) continue;
    const k = knowledgeFor(name, knowledge);
    const pkgDir = path.join(nm, ...name.split('/'));
    const ipkg = readJsonSafe(path.join(pkgDir, 'package.json'));
    const peers = Object.keys(ipkg?.peerDependencies ?? {});
    const isAngular = peers.includes('@angular/core');
    const isDomWidget = DOM_WIDGETS.has(name);
    if (!k && !isAngular && !isDomWidget) {
      // Not installed: guess from the name, runtime dependencies only (UI libraries are never dev-only in apps).
      const runtime = name in (pkg.dependencies ?? {});
      if (ipkg || !runtime || !/(^@niceltd\/|angular|^ng[x2-]|^primeng|material|bootstrap|grid)/i.test(name) || /services$|plugin|eslint/i.test(name)) continue;
    }
    let kind = isDomWidget ? 'dom-widget' : 'angular-library';
    let counts = null;
    if (ipkg && isAngular) {
      counts = countDeclarations(pkgDir);
      if (!counts.components && !counts.directives) continue; // Angular service-only package
      kind = counts.components >= 3 ? 'component-library' : 'directive-library';
    }
    const a11ySources = [];
    if (ipkg) {
      if (fs.existsSync(path.join(pkgDir, 'ai-toolkit', 'component-manifest.json'))) a11ySources.push('ai-toolkit/component-manifest.json');
      if (fs.existsSync(path.join(pkgDir, 'ai-toolkit', 'SKILL.md'))) a11ySources.push('ai-toolkit/SKILL.md');
      if (fs.existsSync(path.join(pkgDir, 'llms.txt')) || fs.existsSync(path.join(pkgDir, 'ai-toolkit', 'llms.txt'))) a11ySources.push('llms.txt');
      if (counts) a11ySources.push('typings');
      if (fs.existsSync(path.join(pkgDir, 'README.md'))) a11ySources.push('README.md');
    }
    libs.push({
      name,
      declared: range,
      installed: ipkg?.version ?? null,
      kind,
      knowledge: k ? k.file : null,
      verifiedVersion: k?.verifiedVersion ?? null,
      components: counts?.components ?? null,
      directives: counts?.directives ?? null,
      a11ySources,
      notes: [],
    });
  }
  const rank = { 'component-library': 0, 'directive-library': 1, 'angular-library': 2, 'dom-widget': 3 };
  return libs.sort((a, b) => (rank[a.kind] - rank[b.kind]) || a.name.localeCompare(b.name));
}

/** Base branch: origin/develop if present, else origin/HEAD, else main/master. */
export function detectBaseBranch(repoRoot) {
  const has = ref => git(['rev-parse', '--verify', '--quiet', ref], repoRoot) !== null;
  for (const b of ['develop', 'development']) if (has(`refs/remotes/origin/${b}`)) return { name: b, ref: `origin/${b}`, source: 'origin has it' };
  const head = git(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'], repoRoot);
  if (head) { const b = head.replace('refs/remotes/origin/', ''); return { name: b, ref: `origin/${b}`, source: 'origin/HEAD' }; }
  for (const b of ['develop', 'main', 'master']) if (has(`refs/heads/${b}`)) return { name: b, ref: b, source: 'local branch' };
  return { name: null, ref: null, source: 'not found' };
}

export function remoteHost(repoRoot) {
  const url = git(['remote', 'get-url', 'origin'], repoRoot) ?? '';
  if (/github/i.test(url)) return 'github';
  if (/bitbucket/i.test(url)) return 'bitbucket';
  if (/dev\.azure|visualstudio\.com/i.test(url)) return 'azure-devops';
  if (/gitlab/i.test(url)) return 'gitlab';
  return url ? 'other' : 'none';
}

export function profilePath(repoRoot) { return path.join(repoRoot, PROFILE_REL); }

export function readProfile(repoRoot) { return readJsonSafe(profilePath(repoRoot)); }

export function writeProfile(repoRoot, profile) {
  const file = profilePath(repoRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(profile, null, 2) + '\n', 'utf8');
  return file;
}

export function refExistsIn(repoRoot, ref) {
  return git(['rev-parse', '--verify', '--quiet', ref], repoRoot) !== null;
}
