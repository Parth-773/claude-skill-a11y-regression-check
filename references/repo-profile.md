# Repo profile: the skill's per-repository memory

The skill runs in many NICE Angular repos with different layouts, libraries and conventions.
Instead of asking the developer the same questions on every run, it saves the answers once in
**`.claude/a11y-regression-check.json`** at the repository root. Every later run reads that file
and only checks it for drift.

It lives in the repo, not in a personal memory, so that the whole team and CI share one source
of truth, and so the scripts can read it deterministically. Recommend that the developer commits
it. If they prefer to keep it local, add the path to `.git/info/exclude`, which does not touch
the team's `.gitignore`.

## First run (no profile yet)

`profile.mjs check` exits 4. Then:

1. **Detect.** `node <skill-dir>/scripts/profile.mjs detect` prints the Angular app(s): each
   `package.json` with `@angular/core`, plus `angular.json`, source roots, the Angular version,
   lint/test scripts, every UI library with its declared range, installed version and the a11y
   sources it ships, the base branch and the git host.
2. **Resolve what detection cannot decide.** Ask only these, batched in one `AskUserQuestion`
   call, and only when needed:
   - several Angular apps found -> which one(s) this skill should cover;
   - no Angular app found -> the path to the Angular `package.json` (then `--app <path>`);
   - base branch, only when it was not found on origin (`save` prints BASE BRANCH UNCONFIRMED; `origin/develop` and `origin/HEAD` count as confirmed) (show what was detected as the
     recommended option);
   - commit the profile for the team (recommended) or keep it local.
3. **Save.** `node <skill-dir>/scripts/profile.mjs save [--app <dir>]... [--base <branch>]`.
   It writes the file and prints it. `--base` marks the branch as confirmed.
4. **Fill the `project` block.** Run `profile.mjs discover`. It counts the localization helper,
   announcer, sr-only class, focus styles, focus utilities and title service, and lists candidate
   shared a11y helper files. Then:
   - If a project knowledge file in `references/projects/` matches the repo (the ClearView one
     matches any repo with a `ClearView Source/` folder), set `project.knowledge` to it and copy
     its suggested block.
   - Otherwise fill each field from the discover output, opening a file or two to confirm. A
     field with no clear winner stays `null`; do not ask about it now. It becomes an ASK later
     only if a finding depends on it.
   Edit the JSON with the Edit tool. Keep it valid JSON.
5. **Claude memory (optional).** If this session has a persistent memory system, also save one
   short memory: "Repo <name>: a11y profile at .claude/a11y-regression-check.json". The pointer
   helps future sessions; the file stays the single source of the data.

Tell the developer in the report's Scope line that a profile was created and where it is.

## Later runs

`profile.mjs check`:

- **exit 0 `PROFILE OK`**: use the printed profile and do not ask anything it already answers.
  Act on any `WARNING:` lines (version drift against knowledge files).
- **exit 5 `PROFILE STALE`**: `package.json` changed, a library was added or removed, or an
  installed version moved. Run `profile.mjs save` (no flags). It re-detects and **keeps** the
  `project` block, every library's `notes`, the chosen apps and a confirmed base branch. Mention
  the refresh in the Scope line. Ask nothing unless save reports a new ambiguity.
- **exit 4**: first run, as above.

## Schema (v1)

```jsonc
{
  "schemaVersion": 1,
  "createdAt": "...", "updatedAt": "...",
  "repo": {
    "name": "cxone-cxdvi-pmn-shared",
    "remote": "github",                          // github | bitbucket | azure-devops | gitlab | other | none
    "baseBranch": { "name": "develop", "ref": "origin/develop", "confirmed": true },
    "instructionFiles": ["AGENTS.md", ".github/instructions/*.md", ".github/pull_request_template.md"]
  },
  "apps": [{
    "root": "ClearView Source",                   // folder holding package.json and node_modules
    "packageJson": "ClearView Source/package.json",
    "angularJson": "ClearView Source/angular.json",
    "sourceRoots": ["ClearView Source/src"],      // the scope filter for diffs
    "sourceRootsOverride": null,                  // set by hand to narrow or widen the scope
    "selectorPrefixes": ["app"],
    "angularVersion": { "declared": "^21.2.21", "installed": "21.2.21" },
    "nodeModulesInstalled": true,
    "commands": { "lint": "npm run lint", "test": "npm run test" },
    "libraries": [{
      "name": "@niceltd/sol-angular", "declared": "file:lib/...tgz", "installed": "1.209.0",
      "kind": "component-library",                // component-library | directive-library | angular-library | dom-widget
      "knowledge": "references/libraries/sol-angular.md", "verifiedVersion": "1.126.0",
      "components": 101, "directives": 13,
      "a11ySources": ["ai-toolkit/component-manifest.json", "typings", "README.md"],
      "notes": [],                                // verified facts learned in this repo (see _unknown-library.md)
      "notesVerifiedFor": null
    }],
    "fingerprint": { "packageJsonSha1": "...", "installed": { "<lib>": "<version>" } }
  }],
  "project": {
    "knowledge": "references/projects/clearview-source.md",   // or null
    "localization": { "helper": "...", "stringFiles": "...", "addKeys": "ask-once" },
    "srOnlyClass": "...", "focusStyles": "...", "announcer": "...",
    "sharedA11yHelpers": ["path", "..."],
    "precedents": [],                             // files that show this repo's accepted a11y fixes
    "notes": []                                   // anything else learned that changes a fix
  }
}
```

## What belongs in the profile, and what does not

Put in the profile facts that stay true across runs and change how a fix is written: library
quirks you verified, where the localization strings live, the focus-ring mechanism, a shared
helper's path, and decisions the developer made that apply repo-wide ("heading levels: page h1,
sections h2"). Leave out per-change findings, open questions about one diff, and anything already
in a knowledge file. Add to `notes` only after you have verified the fact, and keep each note to
one line.
