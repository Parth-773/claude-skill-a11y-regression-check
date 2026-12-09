# a11y-regression-check: Handover 2 (read this first, then `HANDOVER 1.md` for the build history)

Claude Code skill that finds and fixes accessibility (WCAG) problems in new or changed Angular code before it ships. This note is the current state after the Coaching knowledge expansion (2026-12-08). The skill is global: it works in any NICE Angular repo, not one app.

## 1. What the skill does (one minute)
1. Reads the repo profile (`.claude/a11y-regression-check.json`, created on first run, commit it). `scripts/profile.mjs`.
2. Looks at the diff (default: everything changed vs the base branch, incl. uncommitted/untracked).
3. Looks up each UI library component in the installed typings (`scripts/lib-lookup.mjs`) before using any fix.
4. Screens the code with `references/screening-checklist.md`, sorts each finding into **FIX** (auto-apply), **FLAG** (report, human decides) or **ASK** (needs an answer).
5. Applies the FIXes with the recipes in `references/fix-idioms.md`, then reports: Scope, Auto-fixed, Flagged, Open questions, Also noticed, Next steps.
Never: run the app/tests/lint, edit specs, `git add -A`, force-push, write to Jira.

## 2. Folder map
| Path | Role |
|---|---|
| `SKILL.md`, `README.md` | entry point and flow |
| `scripts/` | `profile.mjs`, `lib-lookup.mjs`, `lib/common.mjs` (Node >= 18, no deps) |
| `references/fix-idioms.md` | recipes I1-I17 (the cookbook) |
| `references/screening-checklist.md` | what to look for, sections A-H, with FIX/FLAG |
| `references/libraries/*.md` | per-library facts (SOL, Material/CDK, ag-Grid, PrimeNG, Bootstrap, charts, unknown) |
| `references/projects/clearview-source.md` | ClearView-only facts |
| `references/repo-profile.md`, `bug-batch-prompt.md` | first-run procedure, Jira bug-batch prompt |
| `evals/<case>/` | practice exams: `prompt.md`, `case.yaml`, `graders/`, `files/{base,change,setup.json}`. Not shipped in the packaged `.skill` |
| `MINE-A11Y-BUGS-PROMPT.md` | the prompt used to mine Jira+PR fixes |

Source precedence when facts disagree: installed typings > profile notes > knowledge files.

## 3. What changed on 2026-12-08 (PR #1, branch feat/add-idioms-i15-i17-checklist-and-evals)
Knowledge (4 files, +159 lines, about +13% of reference text):
- New recipes **I15** (pick-one/rating widget as native radio group), **I16** (no naming attribute on a generic-role element), **I17** (no tabindex on a library host that wraps a focusable control).
- Refinements to I1, I2, I8 (narrowed: `role="button" tabindex="0"` is for elements you own), I9, I10, I12, I13, I14; new checklist rows; do-not-copy items.
- `sol-angular.md` section 2b: legacy `@niceltd/sol` 16.x observations, labelled "not verified against typings". `ag-grid.md`: header callbacks, clipped focus ring, no-rows overlay announcement.
Tests: 6 new evals (83 files): aria-label-on-generic-div, faux-list-divs, per-row-delete-duplicate-names, positive-tabindex-header-buttons, rating-widget-radio-group, tabindex-on-wrapper-host.

Rules the new text follows: repo-neutral wording (no ticket keys, PR numbers or app names); rules rest on human-authored fixes only; Claude-co-authored evidence is never the sole support; legacy-library facts live only in the labelled legacy section; three patterns were held out to test generalisation (decorative separators, div page title, always-mounted live region).

## 4. Evaluation result (old = commit 7c106fc vs new)
Same 9 cases (6 new + 3 hold-outs), one run per cell, blind graders, code-only grading:
- Old 29/34 (85%), new 26/35 (74%). The new knowledge did not raise the score on this run.
- Wins for new: positive tabindex, per-row names, faux list. Losses: **rating widget** (new FLAGGED, old rebuilt it) and **generic-div badge** (new kept the `aria-label`).
- Cause: the new checklist/idiom text says FLAG, but the evals expect a FIX. Decide per rule: allow FIX in the simple case, or change the eval's expected outcome to "flag with the recipe". Details: mining folder `EVAL-RESULTS-2026-12-08.md`.
- Weak points of this test: n=1 per cell, report-based criteria not gradable, hold-outs both pass/fail equally (the skill neither learned nor lost the held-out patterns).

## 5. How to run an eval comparison (what we did, repeatable)
1. `git archive` the old commit and the new HEAD into two folders (drop `evals/`).
2. For each case, build a throwaway repo: `files/base` committed on `main`, bare origin, `files/change` committed on `feature/change`.
3. One subagent per case x skill: "read <skill>/SKILL.md and follow it on <repo>, non-interactive, no npm install". Subagents cannot write `report.md`: ask for the report as the reply text if you need it.
4. Wait until EVERY run has finished, then snapshot `git diff --cached HEAD` (exclude `.claude/`) per run, randomise A/B, and have a blind grader score `graders/*.md` per case.
(Scratch scripts of the 2026-12-08 run are in the session scratchpad and may be gone; steps above are enough to rebuild.)

## 6. Open items (next person)
1. Fix the FLAG-vs-FIX mismatch for I15/CHK-11 and I16, then rerun the 2 affected cases (and ideally 3 runs per cell for variance).
2. Open question for the skill owner: keep all 6 evals in PR #1 or only 2-3 (I15, I16, I17).
3. Library notes still unverified against real installs (SOL 1.209 limits table, `verified-version: null` files). Coaching facts are "seen in PR at version X".
4. Deferred: Coaching-specific project file (PRJ-1..3, PRJ-6), hand-check of CXCO-12145 (dropdown aria-label removed with no visible replacement), harder eval cases from `HANDOVER 1.md` section 7.
5. Workflow convention: never commit/push to `main`; every change on a branch + PR with evidence in the PR body.

## 7. Where the evidence lives (local, not in this repo)
`C:\Users\parthy\source\repos\claude-skill-a11y-regression-check-mining\`: `CHECKPOINT1.md`, `PROPOSALS.md`, `final/changelog_*.md` (per-rule verdicts), `LEARNINGS-FROM-COACHING.md`, `EVAL-RESULTS-2026-12-08.md`, `holdout-evals/`. Project memory for Claude: `~/.claude/projects/c--Users-parthy-source-repos-claude-skill-a11y-regression-check/memory/`.

## 8. Update 2026-12-09 (supersedes the open items in sections 4 and 6)
- **FLAG vs FIX settled:** the checklist row for I16 contradicted the I16 idiom (FLAG always vs FIX when evident), and I15 had no FIX condition. Both now say FIX in the simple case, FLAG when unclear (see commit "fix(references): allow FIX in the simple case for I15 and I16"). The evals were not changed.
- **Rerun (Haiku, new skill only, graded on patches by Haiku graders, not blind):** rating-widget-radio-group 6/6, 6/6, 6/6 (was 1/6); aria-label-on-generic-div 5/5, 4/5, 5/5 (was 3/5; criterion 05 NA, reports not graded). Not like-for-like with the 2026-12-08 Sonnet run (different model, 3 runs vs 1).
- **Other 7 cases (graded later the same day, Haiku, 1 run each, code only, report-based checks NA, not blind):** faux-list-divs 5/5, per-row-delete-duplicate-names 6/6, positive-tabindex-header-buttons 3/3, tabindex-on-wrapper-host 4/4, hold-out live region 2/2, hold-out decorative separator 1/2 (no edit, pattern not taught), hold-out div page title 1/2 (no edit; the run suggested an h1 but asked about the heading level). Total 22/24; with the two cases above, 54/57 across 9 cases. Not like-for-like with the 2026-12-08 Sonnet run.
- **Possible regression:** page-title hold-out passed on the Sonnet run and made no edit on Haiku. Model and rules cannot be separated from one run each.
- **Caveats:** faux-list label link passes are loose; the live-region fix always renders its wrapper (stylesheet not checked).
- **Still open:** rerun the page-title hold-out 3 times on old vs new skill; ask the skill owner about 6 vs 2-3 evals; library notes still unverified against installed typings; the 53 AI co-authored cases are not yet mined (small, FLAG-only follow-up PR once PR #1 merges; 33 of the 36 PRs behind them are Claude co-authored, only 8 say static review only).
