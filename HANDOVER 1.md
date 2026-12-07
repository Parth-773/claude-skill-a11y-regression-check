# a11y-regression-check: Handover

Claude Code skill that finds and fixes accessibility (WCAG) problems in new or changed Angular UI
code before it ships. This note covers where it came from, what changed, how it was tested, and
what is left.

## 0. Install (2 minutes)

- **Claude Code:** copy the `a11y-regression-check/` folder to `%USERPROFILE%\.claude\skills\`
  (all repos) or to `<repo>\.claude\skills\` (one repo). Restart Claude Code, then run
  `/a11y-regression-check`.
- **claude.ai:** upload `a11y-regression-check.skill` under Settings → Capabilities → Skills.
- **Needs:** Node ≥ 18, and `npm install` already done in the target repo (the skill reads
  `node_modules`).
- **First run** in a repo creates `.claude/a11y-regression-check.json`. Commit it.

---

## 1. Where it started (v0)

- **Scope:** one repo only (`cxone-cxdvi-pmn-shared`), the `ClearView Source/` app only.
- **Library:** SOL only (`@niceltd/sol-angular`). Other repos and libraries were refused.
- **Knowledge:** hard-coded in `references/sol-and-shared-helpers.md` (SOL limits, ClearView helpers).
- **Lookup script:** `scripts/sol-lookup.mjs`, which read SOL typings only.
- **Workflow:**
  1. diff vs `develop`;
  2. screen with a checklist;
  3. classify each finding as **FIX / FLAG / ASK**;
  4. apply the FIXes;
  5. report.
- **Fix idioms I1–I14:** proven fixes taken from real ClearView bug PRs.
- **Related manual practice:** a "bug batch" prompt for fixing reported Jira a11y bugs, one PR per
  bug.
- **Problems:**
  - It could not be used in other NICE repos.
  - It asked the same setup questions on every run.
  - Its SOL knowledge was pinned to 1.126.0.

## 2. Goals for the rewrite

1. Work in **any NICE Angular repo** that uses SOL, **and** adapt to other UI libraries.
2. **Find the Angular `package.json`** (or ask for it), detect UI libraries and their versions, and
   read library data from `node_modules`.
3. **Remember per-repo setup** after the first run, so nothing is asked twice.
4. Refine and measure with Anthropic's **skill-creator** skill (evals, benchmark, review).

## 3. What was built

### 3.1 Repo profile ("memory")

- **File:** `.claude/a11y-regression-check.json` in the target repo. Commit it, so teammates skip
  setup.
- **Contents (schema v1):**
  - app root and package.json path;
  - source roots;
  - base branch, with a `confirmed` flag;
  - UI libraries with installed versions;
  - a `project` block (localization, sr-only class, focus styles, announcer, helpers, notes);
  - per-library `notes` and `notesVerifiedFor`.
- **Fingerprint:** sha1 of package.json plus installed versions. Any change marks the profile
  **stale**.
- **Kept on refresh:** human-written fields (`project`, library notes, `notesVerifiedFor`,
  `sourceRootsOverride`).
- **Base branch:**
  - auto-confirmed when origin has `develop`/`development`, or from `origin/HEAD`;
  - asked only when still UNCONFIRMED.
- **Non-interactive runs** take the detected defaults and save anyway.

### 3.2 Scripts (Node ≥ 18, no dependencies)

**`scripts/profile.mjs`**

| Command | Purpose | Exit codes |
|---|---|---|
| `check` | Is the profile present and current? | 0 OK, 4 no profile, 5 stale |
| `detect [--app]` | JSON: apps, libraries, versions | |
| `discover [--app]` | One-pass probe for localization, announcer, `.sr-only`, focus styles, title service, a11y helper files | |
| `save [--app] [--base]` | Write or merge the profile | 6 when several apps need `--app` |

**`scripts/lib-lookup.mjs`** (replaces `sol-lookup.mjs`)

- **Usage:** `lib-lookup.mjs <selector|attr|class> [--pkg a,b] [--app dir] [--docs] | --find <text> | --list`
- **Parses** Angular compiled typings: `ɵɵComponentDeclaration` and `ɵɵDirectiveDeclaration`.
  - Handles both input formats: Angular ≥16 `{alias, required, isSignal}` and the older
    `"prop": "alias"`.
  - Follows `extends` to collect inherited inputs.
- **Filters** to a11y-relevant inputs and outputs with an allow/deny regex.
- **Prints** a VERSION WARNING when the installed version ≠ the knowledge file's `verified-version`.
- **SOL extras:** uses `ai-toolkit` (`component-manifest.json`, `sol-knowledge.json`) when present.
- **Exit codes:** 0 found, 1 not found, 2 bad args, 3 no packages.

**`scripts/lib/common.mjs`**: shared helpers.

- `findAngularApps`: package.json files with `@angular/core`, up to depth 5.
- `detectUiLibraries`:
  - excludes framework and tooling packages;
  - classifies each library as component-library, directive-library, angular-library or
    dom-widget (echarts, chart.js, ag-grid, tinymce, …);
  - flags declared-but-not-installed runtime dependencies.
- Also: `loadKnowledge` and `detectBaseBranch`.

### 3.3 Knowledge files

`references/libraries/*.md` have frontmatter `key`, `packages`, `package-prefixes` and
`verified-version`.

| File | Covers |
|---|---|
| `sol-angular.md` | `@niceltd/sol-angular`, `@niceltd/sol`. Verified 1.126.0, plus a **1.209.0 delta** section (chip-group `chipGroupAriaLabel`/`lastTagDeleted`, modal naming, `sol-button.setFocus()`, dropdown default name) |
| `angular-material-cdk.md` | Material and CDK |
| `bootstrap-angular.md` | ng-bootstrap, ngx-bootstrap, bootstrap |
| `primeng.md` | PrimeNG 18+ renames, p-dialog header template, p-toast caveat |
| `ag-grid.md` | `@ag-grid-*` |
| `charts.md` | echarts, chart.js, highcharts |
| `_unknown-library.md` | Procedure for any library without a file. Saves its findings to profile notes |

**Other references**

- `references/projects/clearview-source.md`:
  - ClearView-only facts: shared helpers, the global outline stripper, colour tokens,
    `.language` localization, heading convention, Sonar gotcha;
  - fallbacks for when helpers are missing.
- `references/screening-checklist.md`: library-neutral, sections A–H.
- `references/fix-idioms.md`: I1–I14, with SOL syntax translated through the library files.
- `references/repo-profile.md`: first-run procedure and the profile schema.
- `references/bug-batch-prompt.md`: the Jira bug-batch prompt, generalized.

**Source precedence:** installed typings / fesm > profile notes > knowledge files. Stale notes are
rewritten and listed in "Next steps".

### 3.4 SKILL.md flow

| Step | What happens |
|---|---|
| 0 | `profile.mjs check` → use the profile / refresh it / run the first-run setup |
| 1 | Scope: working tree (default), path, branch or PR. Ticket mode fixes only what the ticket describes; anything else goes under "Also noticed" |
| 2 | Library lookup first (`lib-lookup.mjs`), with version drift checks |
| 3 | Screen with the checklist |
| 4 | Classify each finding as FIX / FLAG / ASK (wording and localization rules below) |
| 5 | Apply FIXes only |
| 6 | Report sections: Scope (profile, versions, warnings), Auto-fixed, Flagged, Open questions, Also noticed, Next steps |

**Wording and localization rules (step 4)**

- Derive wording from visible text. With nothing to derive from, it is an ASK.
- New strings use the project's localization mechanism with new keys.
- Adding keys to resource files is **one ASK per run**.

**Rules kept from the bug-batch workflow**

- Don't run the app, tests or lint.
- Don't edit specs.
- Never `git add -A`, force-push or write to Jira.

## 4. How it was refined (skill-creator loop)

### 4.1 Eval setup

- **Cases live in** `evals/<case>/` with `prompt.md`, `case.yaml`, `graders/NN-*.md` and
  `files/{base,change,setup.json}`.
- **Fixture builder:** `a11y-regression-check-workspace/build-fixture.sh`. It creates:
  - a git repo with a bare origin and a feature branch;
  - a `node_modules` **junction** to real pmn-shared `node_modules`;
  - an optional pre-saved profile.
- **Runs:** each case runs with the new skill and the old skill (snapshot in
  `workspace/skill-snapshot`).
- **Grading:** results go to `grading.json`, then `aggregate_benchmark` and `generate_review.py`.

| Case | Tests |
|---|---|
| `clearview-sol-first-run` | First run in pmn-shared: profile created, SOL 1.209 version warning, export-dialog fixes |
| `primeng-material-other-repo` | Non-SOL repo (PrimeNG 21 and Material 21): detection, translate-pipe keys, p-dialog/p-toast handling |
| `existing-profile-reuses-memory` | Saved profile: nothing asked, team note used, chip-group `lastTagDeleted` → `setFocus()` |

### 4.2 Results

| Iteration | New skill | Old skill | Notes |
|---|---|---|---|
| 1 | 26/26 (100%) | 57% | Old skill refused the PrimeNG/Material repo (1/10) |
| 2 | 27/27 (100%) | 53% | Old baselines reused for cases 1–2 |

**Changes in iteration 2**

- **Translation:** new strings use translate-pipe keys, not English literals.
- **Base branch:** auto-confirmed from origin.
- **Library notes:** saved to the profile and cited in later runs.
- **ASK:** dropdown wording with no visible source stays an ASK.
- **PrimeNG:** p-dialog header-template idiom; p-toast FLAG.
- **ClearView:** fallbacks for when helpers are missing.
- **Eval case 3:** corrected (real chip-group inputs; new grader for `lastTagDeleted`).

**Cost:** about 27% more tokens on first runs. Runs with an existing profile are faster.

**Reports:** `workspace/iteration-1-review.html`, `iteration-2-review.html`, plus `benchmark.md` in
each iteration folder.

### 4.3 Bugs found and fixed while building

- `discover` took 28 s → single-pass file read (2.2 s).
- Helper-file regex matched "announcements" and "variance" → tightened.
- `--base main` produced a non-existent origin ref → `refExistsIn` check.
- Warning spam per library and from devDependencies → collapsed into one line, runtime dependencies
  only.
- `listDts` skipped `src/` → exclusion removed.
- An unquoted `: ` in the description broke the YAML frontmatter → description quoted.

## 5. Packaging

- **Output:** `a11y-regression-check.skill`. Contains SKILL.md, README, 3 scripts and 12
  references; evals are excluded.
- **Command:** `PYTHONIOENCODING=utf-8 python -m scripts.package_skill <dir>`, from skill-creator.
  The encoding setting is needed on Windows.
- **`argument-hint`:** the packager rejects it, so it is removed in a **staged copy only**. The
  source keeps it for the Claude Code slash-command hint.

## 6. Folder map

```
a11y-regression-check/                 skill source (edit here)
  SKILL.md  README.md
  scripts/  profile.mjs  lib-lookup.mjs  lib/common.mjs
  references/  repo-profile.md  screening-checklist.md  fix-idioms.md  bug-batch-prompt.md
               libraries/*.md  projects/clearview-source.md
  evals/    3 cases
a11y-regression-check-workspace/       eval runs, fixtures, review HTML, old-skill snapshot
a11y-regression-check.skill            packaged build
```

> ⚠️ The workspace fixtures contain `node_modules` **junctions**. Delete them with
> `cmd /c rmdir <dir>` or Explorer, **never `rm -rf`**, which follows the junction into the real
> repo.

## 7. Open items / ideas for next refinement

1. **SOL limits table:** not fully re-verified for 1.209.0. Re-check it, then bump
   `verified-version` in `sol-angular.md` to stop the warning.
2. **Library files:** `primeng.md`, `angular-material-cdk.md` and others have
   `verified-version: null`. Verify them against a real install.
3. **Harder eval cases to add:**
   - an unknown NICE-internal library (tests `_unknown-library.md`);
   - a monorepo with several Angular apps (`save` exit 6 → `--app`);
   - `node_modules` missing (warning path);
   - report-only branch / PR mode;
   - ticket mode with an already-fixed bug.
4. **More project files:** add `references/projects/*.md` for other NICE repos as teams adopt the
   skill (copy the `clearview-source.md` structure).
5. **Mine past fixes:** use `MINE-A11Y-BUGS-PROMPT.md` (Jira bugs + their GitHub PRs) to add
   idioms, library limits, checklist items and eval cases from real fixes.
6. **First-run cost:** could be reduced by caching `discover` results.
7. **Description triggering:** not yet optimized with skill-creator's description-eval loop.

## 8. How to change it safely

1. Edit the source folder, not the `.skill` file.
2. Add or adjust an eval case in `evals/` for the behaviour you change.
3. Run the cases with skill-creator: new skill vs `skill-snapshot` (or vs the previous iteration).
4. Grade, then compare in the review HTML. Keep the pass rate at 100%, and check the token cost.
5. Repackage. Bump `verified-version` in any library file you re-checked.
