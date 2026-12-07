# Adopting a UI library the skill has no notes for

Use this when the change uses a component from a library that has neither a knowledge file in
`references/libraries/` nor `notes` in the repo profile. Examples: NICE-internal packages such
as `@niceltd/cxone-domain-components`, Kendo, DevExtreme, Syncfusion, Taiga, Clarity, ng-zorro,
or a team's own shared library. Spend a few minutes doing this once, then save what you learned so
the next run can skip it.

## 1. Get the real API

```bash
node <skill-dir>/scripts/lib-lookup.mjs --list --pkg <package>          # what it declares
node <skill-dir>/scripts/lib-lookup.mjs <selector> --pkg <package> --docs
```

The lookup reads the compiled Angular typings, so it works for any Angular library. It prints
own and inherited inputs, flags the a11y-relevant ones, and shows README lines that mention
accessibility.

## 2. Find the library's own accessibility guidance

Search the installed package, outside nested `node_modules`:

- `README.md`, `docs/`, `*.md`, `llms.txt`, `ai-toolkit/` (a SOL-style toolkit may exist in
  other NICE libraries too).
- `grep -ril "aria-\|accessib" node_modules/<package> --include=*.md` (keep it shallow).
- If it peers on `@angular/cdk`, its overlays and dialogs probably use CDK focus trapping and
  `LiveAnnouncer`, and [angular-material-cdk.md](angular-material-cdk.md) applies to them.

Online docs are fine when the session can browse them, but match them to the **installed**
version.

## 3. Answer the four questions that decide every fix

For each component the change uses:

1. **How is the accessible name passed?** A typed input (`ariaLabel`, `label`, `[aria-label]`
   alias) or native content projection. Check whether raw `aria-*` on the host is forwarded:
   search the `fesm*/` bundle for the input name or `setAttribute('aria-`. If nothing forwards it,
   host ARIA is wasted.
2. **Where does focus go** when it opens, closes, or is destroyed (dialogs, menus, popovers)?
   Look for `autoFocus`/`restoreFocus`-style options.
3. **What is announced?** Look for built-in live regions (toasts, validation, result counts), so
   you do not add a second one.
4. **What keyboard model does it ship?** Arrow keys, Escape, Home/End. Do not stack custom
   handlers on top.

If a question has no answer after looking, that component's related findings become **ASK**
(Step 4 of SKILL.md). Do not invent a workaround.

## 4. Save what you learned (this is the "memory")

Append short, verified facts to that library's `notes` in `.claude/a11y-regression-check.json`
and set `notesVerifiedFor` to the installed version, for example:

```json
"notes": [
  "cxone-date-range: name via [ariaLabel] input; host aria-label is not forwarded (checked fesm2022)",
  "cxone-side-panel: no focus restore on close; restore to opener manually"
],
"notesVerifiedFor": "36.20.0"
```

`profile.mjs save` keeps these notes when it refreshes the profile. When the installed version
moves past `notesVerifiedFor`, treat the notes as leads to re-check, not as facts. If a library
turns out to be used widely across NICE projects, propose a proper knowledge file for this skill
to its maintainers (put that suggestion under "Next steps" in the report).
