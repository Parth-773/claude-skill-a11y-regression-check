---
name: a11y-regression-check
description: "Finds and fixes accessibility (a11y, WCAG) problems in new or changed Angular UI code (templates, TS, SCSS) in any NICE repo before it ships. Knows SOL (@niceltd/sol-angular, @niceltd/sol) and adapts to the repo's other UI libraries (Material/CDK, PrimeNG, ng-bootstrap, ngx-bootstrap, ag-Grid, charts, NICE internal libraries) by reading installed typings in node_modules. First run in a repo saves a profile (package.json location, libraries, versions, conventions) so later runs ask nothing. Auto-fixes mechanical issues, flags judgment calls, asks when unclear. Use whenever someone wants to a11y-check, review or audit changed UI code, before a PR, after adding a dialog, form field, button, grid, chart, tooltip, heading or custom control, or when fixing a reported a11y bug (Jira ticket; screen reader, keyboard, Dragon, contrast or zoom defect) in an Angular component. Default scope: everything changed vs the base branch, incl. uncommitted and untracked files. Not for full-app audits or non-Angular frontends."
argument-hint: "[path | branch | PR number]"
---

# A11y check for new Angular code (NICE repositories)

**Objective:** find and fix accessibility defects in the code that was just written. Use what NICE
teams have already learned the hard way (screen reader, keyboard, voice-control, zoom/reflow
findings) and the real API of the UI libraries installed in *this* repo. Do not use generic WCAG
advice and do not guess.

**Input:** `$ARGUMENTS` (empty, a path, a branch name, or a PR number; see Step 1).

`<skill-dir>` below means this skill's base directory (shown when the skill loads). Run every
command from the repository root (`git rev-parse --show-toplevel`). The scripts need Node 18+ and
only read, except `profile.mjs save`.

Read only the files you need:

| File | Read when |
|---|---|
| [references/repo-profile.md](references/repo-profile.md) | Step 0 says the profile is missing or stale |
| [references/screening-checklist.md](references/screening-checklist.md) | Step 3: always, the sections the routing table picks |
| [references/fix-idioms.md](references/fix-idioms.md) | Step 5: the recipe (`I1`..`I14`) for each finding |
| `references/libraries/<lib>.md` | Step 2: for each library the change uses (listed in the profile as `knowledge`) |
| [references/libraries/_unknown-library.md](references/libraries/_unknown-library.md) | Step 2: a library with no knowledge file and no profile notes |
| `references/projects/<project>.md` | the profile's `project.knowledge` names one |
| [references/bug-batch-prompt.md](references/bug-batch-prompt.md) | someone asks how to fix a list of a11y tickets |

## Operating rules

1. **Diff-caused.** A finding must be *introduced or exposed by the change*. Read the whole
   component (template, class, styles) as context, because many regressions sit on unchanged
   lines: a new `*ngIf`/`@if` wrapped around an existing live region, a component newly rendered
   twice so its old static `id` is now duplicated, a removed `.focus()` call that an untouched
   close handler relied on. Problems that existed before the change and are not made worse by it
   are out of scope: mention them at most once, as "pre-existing", and never fix them unasked.
2. **Library first.** For any component from a UI library, look up its real inputs (Step 2)
   before writing ARIA, a workaround or a hand-built control. Library components often ignore raw
   ARIA on their host, and the knowledge you carry may be for a different version.
3. **Ask when in doubt, after looking.** Do the lookup, then ask. Never guess at user-facing
   wording, heading levels, or a workaround for a missing library feature (Step 4).
4. **Fix what is mechanical, flag what is judgment.** Never silently re-implement focus
   management, nested-dialog ARIA, grid keyboard models or custom widgets.
5. **Match the neighbourhood.** Use the file's existing style, helpers and localization pattern,
   and honour the instruction files listed in the profile (`AGENTS.md`, `CLAUDE.md`,
   `.github/instructions/*.md`). Keep `*ngIf` if the file uses it; do not migrate syntax or refactor.
6. **Control flow is equivalent.** Everything said about `*ngIf` applies equally to `@if`/`@else`,
   `@switch`/`@case`, `@for ... @empty`, `*ngSwitchCase` and `@defer`: each creates and destroys
   DOM. A live region must not live inside any of them, and content inside `@defer` does not
   exist until it loads (no focus target, no `aria-labelledby` target).
7. **No side effects beyond edits.** Do not launch the app or a browser, run the dev server, run
   Sonar, run tests or lint, fetch, commit, push or open a PR. Do not add or edit specs unless
   asked (note which touched files have no spec coverage). The only file the skill writes outside
   the change is its own repo profile (Step 0).
8. **Edit only what is checked out.** In report-only mode (Step 1), make no edits at all: every FIX
   becomes a "suggested fix" with the exact change.

## Step 0: load the repo profile (memory)

```bash
node <skill-dir>/scripts/profile.mjs check
```

- **exit 0, `PROFILE OK`**: use the printed profile: app root(s), source roots, base branch, UI
  libraries with installed versions, knowledge files, notes, and the `project` block
  (localization, sr-only class, focus styles, shared helpers). Do not ask anything it already
  answers. Note any `WARNING:` lines for the report.
- **exit 5, `PROFILE STALE`**: run `node <skill-dir>/scripts/profile.mjs save` (no flags). It
  re-detects and keeps everything people filled in. Mention the refresh in the report.
- **exit 4, no profile (first run in this repo)**: follow
  [references/repo-profile.md](references/repo-profile.md). In short: `profile.mjs detect`; ask
  only what detection cannot settle (which Angular app if there are several, the `package.json`
  path if none was found, the base branch only when `save` prints BASE BRANCH UNCONFIRMED, whether to
  commit the profile), batched in one question; then `profile.mjs save`, `profile.mjs discover`,
  and fill the `project` block. In a non-interactive run, take the detected values, save the
  profile anyway, and list the setup questions in the report. Setup defaults are safe because
  they are reversible and cheap to change later.

If no Angular `package.json` exists anywhere and the developer confirms this is not an Angular
repo, say that the skill does not apply and stop.

## Step 1: resolve scope

1. **Pick the mode from the input:**

   | Input | Mode | Edits? |
   |---|---|---|
   | empty | **working tree**: branch commits + staged + unstaged + untracked vs the base | yes |
   | an existing path | **path**: every file under it, in full (whole file is in scope) | yes |
   | a branch name equal to the current branch | same as working tree | yes |
   | any other branch name | **branch**: `BASE...<branch>`, read from git objects | **no, report-only** |
   | a number (or `#n`, or a PR URL) | **PR**: see 1c | report-only unless its head is checked out |

   The mode comes **only from the skill's arguments**. A path, branch or PR mentioned elsewhere in
   the conversation does not change it: "I added a component under `<path>`, check my changes"
   with no arguments is working tree mode, and the files under that path are simply part of the
   diff. When invoking this skill yourself, pass a path argument only if the developer explicitly
   asked for files to be scanned in full whether or not they changed. If an argument is ambiguous
   (for example a token that is both a path and a branch), ask which was meant.

2. **Base and scope roots** come from the profile: `BASE_REF = repo.baseBranch.ref` (for example
   `origin/develop` or `origin/main`), and the scope roots are each app's `sourceRootsOverride` or
   `sourceRoots`.
   ```bash
   BASE=$(git merge-base HEAD "$BASE_REF")          # branch mode: git merge-base <branch> "$BASE_REF"
   ```
   If the ref does not resolve, try the local branch of the same name, then ask. Do not fetch. If
   the remote ref is more than a few days old (`git log -1 --format=%cr "$BASE_REF"`), say so in
   the report so the developer can fetch and re-run.

   **1a. Working tree mode** (`git diff develop...HEAD` alone is wrong: it is empty on the base
   branch and misses uncommitted work). Run these for each scope root:
   ```bash
   git diff --name-status -M --diff-filter=ACMR "$BASE" -- "<scopeRoot>"   # committed + working tree
   git ls-files --others --exclude-standard -- "<scopeRoot>"                # untracked
   ```
   **1b. Branch mode** (report-only): `git diff --name-status -M --diff-filter=ACMR "$BASE" "<branch>" -- "<scopeRoot>"`,
   and read file contents with `git show "<branch>:<path>"`.

   **1c. PR mode.** On GitHub this needs the `gh` CLI, authenticated (`gh auth status`). On other
   hosts (profile `repo.remote`), or when `gh` is unavailable, ask for the branch name and use
   branch mode.
   ```bash
   gh pr view <n> --json number,baseRefName,headRefName,headRefOid
   ```
   - The base is the PR's `baseRefName`: use `origin/<baseRefName>`.
   - If `headRefName` is the current branch and `HEAD` equals or contains `headRefOid`, use
     working tree mode against that base, and edits are allowed.
   - Otherwise report-only: `gh pr diff <n> --patch` for changed lines; read full files with
     `git show origin/<headRefName>:<path>` or `gh api`.

3. **Keep:** `*.component.html`, `*.component.ts` (incl. inline templates), other `.html`/`.ts`
   that build UI, and `.scss`/`.css`/`.less` (contrast, focus, zoom, reflow). Skip `*.spec.ts`
   (note them), generated code and `node_modules`. Legacy AngularJS files are in scope only if
   changed.

4. **Changed lines** for each kept file:
   - modified/added: `git diff -U0 "$BASE" -- <file>` (branch mode: `"$BASE" "<branch>"`)
   - renamed (`R` status): `git diff -U0 -M "$BASE" -- <oldPath> <newPath>`, so only real edits show
   - untracked: the whole file is new.

   Then load the rest of each touched component (its `.html`/`.ts`/`.scss` siblings) as context
   for rule 1. If the file list is empty, say so and stop; do not widen the scope.

### Scope a run to one reported bug (ticket mode)

When the conversation hands you a specific defect (a Jira a11y ticket, or a bug-batch run as in
[bug-batch-prompt.md](references/bug-batch-prompt.md)), the run is usually in path mode on the
component folder. Fix **only what the ticket describes**. List other findings under "Also noticed"
with file:line and do not edit them. If the defect is already fixed in the current code, say so
with file:line and the commit that fixed it (`git log -L` or `git log -S`), and make no edit.

## Step 2: library first

Inventory every library component and directive the changed lines use or touch: element
selectors such as `<sol-x>`, `<p-x>`, `<mat-x>`, `<ngb-x>`, internal `<cxone-x>`, and attribute
selectors such as `[matTooltip]`, `[pTooltip]`, `[ngbTooltip]`, `[solTooltip]`, `button[mat-button]`.
Also note library services the TS uses (`MatDialog`, `NgbModal`, `BsModalService`, `DialogService`,
`SolModalService`). For each one:

```bash
node <skill-dir>/scripts/lib-lookup.mjs <selector-or-attribute>          # e.g. sol-dropdown, matTooltip, p-dialog
node <skill-dir>/scripts/lib-lookup.mjs <selector> --docs                 # plus SOL long-form docs or README a11y lines
node <skill-dir>/scripts/lib-lookup.mjs --find <text> [--pkg <name>]      # search; --list lists selectors
```

The lookup reads the **installed** typings, so it is right for this repo's version. It prints own
and inherited inputs, flags the a11y-relevant ones, and adds the SOL ai-toolkit manifest block
when present. Then:

1. Read that library's knowledge file (the profile's `knowledge`) and its `notes` in the profile.
   **Precedence when they disagree:** installed typings or `fesm*` bundle > profile notes >
   knowledge file. The code is what ships, while notes and knowledge files are memories that can
   go stale. On a conflict, follow the typings, rewrite the stale note (set `notesVerifiedFor` to
   the installed version), and name the stale knowledge-file row under "Next steps" so the
   skill's maintainers can fix it.
2. Apply the decision rule: an input exists in the typings or manifest -> use it. The library
   ships a built-in for the whole job (I14) -> prefer it (FLAG if visuals change). A documented
   limit -> its listed workaround. None of these -> do not invent a workaround and do not put raw
   ARIA on the host: **ASK** (wrapper element, local workaround, or accept and track for the
   library team).
3. **Version drift.** If the lookup or profile prints a VERSION WARNING, the knowledge file's
   limits were verified against another version. Confirm each limit you rely on in the typings
   (or the `fesm*` bundle) before using it, and state the mismatch in the report's Scope line.
4. **Unknown library** (no knowledge file, no notes): follow
   [_unknown-library.md](references/libraries/_unknown-library.md), then save verified facts to
   that library's `notes` in the profile, so the next run does not repeat the work.
5. **Not installed** (no `node_modules`): say so, ask the developer to run `npm install`, and
   meanwhile rely on the knowledge file, marking every library-dependent finding as unverified.
6. If a library's own MCP server is connected in this session (for example SOL's
   `sol-component-library`), you may use it as an extra source. Do not register one yourself;
   that changes team config.

## Step 3: screen the changed code

1. Inventory what the change builds (buttons/icons, form fields, dialogs, show/hide logic, lists,
   headings, grids, charts, styles, new strings).
2. Use the routing table in [screening-checklist.md](references/screening-checklist.md) and walk
   only the sections that apply. The four highest-yield checks for any change:
   - **Names:** every interactive element has an accessible name that contains its visible text;
     repeated controls are distinguishable; ARIA is on the right element (typed library input,
     not a raw host attribute).
   - **Focus:** nothing that holds focus is removed (`*ngIf`/`@if`, dialog/menu close, delete)
     without an explicit, correct focus destination.
   - **Announcements:** state, error and result changes reach assistive tech, and the live region
     is never destroyed by conditional rendering.
   - **Reusability:** no duplicate static ids on anything repeatable; no hand-rolled version of
     something the library or a shared project helper already provides.
3. When copying from neighbouring code, check it against the **do-not-copy lists** (checklist,
   library files, project file).

## Step 4: decide: FIX, FLAG or ASK

| Class | Examples | Do |
|---|---|---|
| **FIX** (mechanical, behaviour-preserving, one element) | missing name where the meaning is evident; static id -> instance id; conditional live region -> keep mounted / `[show]`; raw host ARIA -> typed input; `tabindex="0"` on static text; `outline:none` -> project focus style; hard-coded failing colour -> token; native heading swap; built-in counter instead of a duplicate; missing Space handler | Edit using the recipe, in the file's style (report-only mode: report the exact edit instead) |
| **FLAG** (judgment, or a wide blast radius) | focus restore with uncertain timing; nested/stacked dialogs; grid Tab/arrow models, header renderers, `rowSelection`; roving tabindex, listbox, drag/resize keyboard support; DOM-order reversal; a new informative chart without a11y support; replacing a hand-rolled control with a library built-in; a third copy of an existing workaround; hidden-label designs; introducing an API with no precedent in the repo (`afterNextRender`) | Do **not** edit. Report file:line, the problem, the recipe or precedent to follow, and the manual check |
| **ASK** (a decision only the developer can make) | label, error or announcement **wording** that cannot be derived from visible text; heading level when the page has no precedent; the library lacks the capability and several workarounds exist; modal vs non-modal semantics; page-title changes; whether to add keys to resource files outside the component | Use `AskUserQuestion` (recommended option first, at most 4 questions per call, batched). If no one can answer (non-interactive run), list it under "Open questions" with your recommended default, and make no assumption-based edit unless the caller told you to apply defaults |

Rules of thumb:

- **Wording.** When a FIX needs new user-facing text, derive it from the visible text, tooltip,
  icon meaning or neighbouring wording ("Delete user" for a trash icon in a user dialog, "Remove
  Ana" for a per-row delete). If there is nothing on screen to derive it from (a dropdown with no
  nearby text), the wording is an ASK.
- **Localization.** Write new strings the way the component already writes strings
  (`project.localization`):
  - Helper with an English default (`getLocalizationString('Key', 'Default')`): use it with a
    new key.
  - Key-only mechanism (`'key' | translate`, i18next keys): use it with a new key that follows
    the file's naming (`users.delete`).
  - In both cases, adding the key to the resource files (`.language`, `assets/i18n/*.json`,
    `.xlf`) is the single "add these keys?" ASK, asked once per run with all keys listed. If no
    one answers, or the resource files are not in the checkout, list the keys and their English
    text under "Next steps".
  - If the component has no localization mechanism at all, follow the file's existing pattern and
    add one line under "Next steps" saying its strings need localizing; this is not an open
    question. Never add redundant ARIA: a `role` on a native element, an `aria-label` equal to
the button's visible text, `aria-hidden` on focusable content, or a positive `tabindex`. Keep aria
text free of hyphens and symbols (JAWS reads them aloud).

When the developer's answer is a repo-wide convention ("section headings are h2", "always use
LiveAnnouncer"), add it to `project.notes` in the profile so it is not asked again.

## Step 5: apply fixes

Skip this step in report-only mode.

- One minimal edit per finding, following the recipe in [fix-idioms.md](references/fix-idioms.md)
  translated to the library in use.
- Re-read the edited region once to confirm it still parses (balanced tags and braces) and that
  the binding names exist on the component (typings) or class. Check that any new visually hidden
  class is defined where it is used.
- Do not touch unrelated lines, formatting, or other files. Do not edit specs.

## Step 6: report

Finish with a concise Markdown report:

1. **Scope:** mode (and whether report-only), base ref (and its age if stale), the profile
   (loaded / created / refreshed), each UI library involved with its installed version and any
   VERSION WARNING, files scanned (count), files skipped (specs noted).
2. **Auto-fixed** (report-only mode: **Suggested fixes**): `file:line` - what changed - recipe
   (`I#`) - **manual check** (e.g. "JAWS+NVDA: tab to X, expect 'Y'; Dragon: say 'click Y'").
3. **Flagged for review:** `file:line` - problem - recipe or precedent - why it was not auto-fixed.
4. **Open questions** (anything not answered): the question and your recommended default.
5. **Also noticed / pre-existing** (out of scope, a few lines at most).
6. **Clean:** files with no findings.
7. **Next steps for the developer:** the profile's lint and test commands, run from the app root;
   a manual pass with keyboard only, a screen reader (JAWS and NVDA behave differently), Dragon if
   a name changed, and 200% zoom / 320 px width if layout CSS changed. Say which of these apply.
   If the profile was created or changed in this run, suggest committing
   `.claude/a11y-regression-check.json`.

Never claim "accessible" or "verified". Say what was checked statically and what still needs a
human with assistive technology.
