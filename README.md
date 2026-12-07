# a11y-regression-check

Finds and fixes accessibility problems in **new or changed** Angular UI code (templates,
component TS, SCSS) in any NICE repository, before it ships.

It checks the change against fix idioms that NICE teams have already proven, and against the real
API of the UI libraries installed in the repo. It knows SOL (`@niceltd/sol-angular` and legacy
`@niceltd/sol`) in depth and has notes for Angular Material/CDK, PrimeNG, ng-bootstrap, ngx-bootstrap,
ag-Grid and the chart libraries. For any other Angular library it reads the compiled typings in
`node_modules`. Mechanical issues are fixed, judgment calls are flagged, and unclear ones are put
to the developer as questions.

It is not a full-application audit tool, and it does not apply to non-Angular frontends.

## Usage

```
/a11y-regression-check                 # everything new vs the base branch (committed + uncommitted + untracked)
/a11y-regression-check <path>          # scan the files under a path, in full
/a11y-regression-check <branch>        # another branch vs the base - report-only, no edits
/a11y-regression-check <PR number>     # a PR vs its own base - report-only unless its head is checked out (GitHub, needs gh)
```

Run it before opening a PR, after adding any dialog, form field, button, grid, chart, tooltip,
heading or custom interactive element, or to fix a reported a11y bug. For a batch of Jira tickets,
see `references/bug-batch-prompt.md`.

## First run in a repo: the profile

The first run detects the repo and saves **`.claude/a11y-regression-check.json`**:

- the Angular `package.json` / `angular.json` and source roots (it asks if there are several, or none);
- the base branch (`origin/develop` when present, otherwise `origin/HEAD`; confirmed once);
- every UI library with its declared and installed version, the a11y sources it ships, and the
  skill's knowledge file for it;
- project conventions: localization mechanism, sr-only class, focus-ring styles, announcer,
  shared a11y helpers.

Later runs only check the profile for drift (a changed `package.json`, an upgraded or new
library) and refresh it without asking again. Facts learned about a library or a repo-wide
decision go into the profile's `notes`, so nobody has to answer the same question twice. Commit
the file to share it with the team.

## Scripts (Node 18+, no dependencies)

Run from anywhere inside the target repository:

```bash
node <skill-dir>/scripts/profile.mjs check        # profile present and current? (exit 0 ok, 4 missing, 5 stale)
node <skill-dir>/scripts/profile.mjs detect       # what the repo looks like now (JSON, writes nothing)
node <skill-dir>/scripts/profile.mjs discover     # candidate project conventions (JSON, writes nothing)
node <skill-dir>/scripts/profile.mjs save [--app <dir>] [--base <branch>]   # write/refresh the profile, keeping human edits

node <skill-dir>/scripts/lib-lookup.mjs sol-dropdown            # any selector: sol-*, mat-*, p-*, ngb*, internal
node <skill-dir>/scripts/lib-lookup.mjs matTooltip              # attribute selectors without brackets
node <skill-dir>/scripts/lib-lookup.mjs p-dialog --pkg primeng --docs
node <skill-dir>/scripts/lib-lookup.mjs --find ariaLabel
node <skill-dir>/scripts/lib-lookup.mjs --list --pkg @angular/material
```

`lib-lookup.mjs` exit codes: 0 ok, 1 usage, 2 nothing installed, 3 no match. It prints a
**VERSION WARNING** when the installed library differs from the version its knowledge file was
verified against.

## Files

| File | Purpose |
|---|---|
| `SKILL.md` | The process the skill follows |
| `references/repo-profile.md` | First-run setup and the profile schema |
| `references/screening-checklist.md` | What to look for, and the action for each |
| `references/fix-idioms.md` | Fix recipes `I1`-`I14` |
| `references/libraries/*.md` | Per-library a11y notes (frontmatter `packages`, `verified-version`) |
| `references/libraries/_unknown-library.md` | How to adopt a library the skill has no notes for |
| `references/projects/*.md` | Per-project knowledge (ClearView today) |
| `references/bug-batch-prompt.md` | Prompt template for fixing a list of a11y tickets |
| `scripts/profile.mjs` | Detect / save / check the repo profile |
| `scripts/lib-lookup.mjs` | Component API lookup from installed typings (+ SOL manifest) |
| `scripts/lib/common.mjs` | Shared detection code |

## What it will not do

Launch the app, run tests, lint or Sonar, fetch, edit specs, commit, push or open a PR, or edit
files that are not checked out. The only file it writes outside the change is its own profile.
After a run, execute the profile's lint and test commands, and do a manual pass with keyboard, a
screen reader (JAWS and NVDA differ), and Dragon or zoom where relevant.

## Maintenance

- **Adding a library:** create `references/libraries/<key>.md` with frontmatter `key`,
  `packages` (exact names) or `package-prefixes`, and `verified-version` (or `null`). The scripts
  pick it up automatically. Keep entries to verified facts and say "verify" where behaviour is
  version-dependent.
- **Adding a project:** create `references/projects/<name>.md` and a suggested `project` block;
  mention the detection hint in `references/repo-profile.md`.
- **On a library upgrade** (for example SOL): re-check the limits table in its knowledge file
  against the new typings, then update the table heading and `verified-version` together.
- Paths cited in the references are precedents. If a cited file moves, search for the symbol: the
  idiom matters more than the path.
