---
key: sol-angular
packages: ["@niceltd/sol-angular", "@niceltd/sol"]
verified-version: 1.126.0
---
# SOL (`@niceltd/sol-angular`, legacy `@niceltd/sol`)

NICE's design-system library. Selector prefix `sol-` (plus `[solTooltip]`, `[solPopover]`),
`OnPush`, custom outputs such as `(buttonClick)` rather than `(click)`. Newer versions use signal
inputs (`label()`, `ariaLabel()`); bind them the same way in templates.

**Two generations.** `@niceltd/sol-angular` 1.x is the current one and ships an `ai-toolkit/`
folder (component manifest, long-form docs, its own `SKILL.md`, an MCP server). The older
`@niceltd/sol` (13.x-16.x) has no ai-toolkit and a different API. For `@niceltd/sol`, rely on
the typings lookup only and treat every row of the limits table below as unverified; workarounds
written for 16.x may be obsolete in sol-angular and the reverse.

## 1. Look before deciding

Sources, cheapest first:

1. `node <skill-dir>/scripts/lib-lookup.mjs sol-dropdown`: typings inputs (own and inherited),
   outputs, and when present the ai-toolkit manifest block (role, keyboard model, documented
   violations, anti-patterns). `--docs` adds SOL's long-form docs; `--find <text>` searches.
2. Typings: `node_modules/@niceltd/sol-angular/types/niceltd-sol-angular-<name>.d.ts` (the
   `ɵcmp` line). The compiled `fesm2022/*.mjs` is the final word on behaviour (which attributes
   it really sets, what it forces).
3. SOL's own guidance: `node_modules/@niceltd/sol-angular/ai-toolkit/SKILL.md` (icon-only
   buttons need `[ariaLabel]`, form controls need `[label]`, never remove focus outlines,
   announce state changes, no keyboard traps).
4. SOL's MCP server (`ai-toolkit/mcp-server.mjs`, registered as `sol-component-library`). If it
   is connected in the session, its tools are an extra source. Do not register it from this
   skill: that writes `.mcp.json`, a team config change.

**The manifest is hand-curated and lags the code.** An input exists if *either* the manifest or
the typings (direct or inherited) list it. Known gaps at 1.126: `sol-dropdown` `ariaLabel`,
`sol-modal` `manageInitialFocus` / `useAlertDialogRole`, `sol-text-input` camelCase aria inputs,
`sol-radio-group` `label`/`labelHelpText`/`errorMessage` (inherited). `sol-grid` reports
`supportsAriaLabel: false` while the typings expose `[ariaLabel]`. Never call an input
"missing" on the manifest alone.

## 2. Known limits and quirks (verified against sol-angular 1.126.0)

If the installed version differs (the lookup prints a VERSION WARNING), each row is a lead, not
a fact: confirm it in the typings or `fesm2022` before relying on it. After re-checking on an
upgrade, update this table and the `verified-version` at the top together.

| Component | Limit / quirk | What to do |
|---|---|---|
| any `sol-*` host | raw `[attr.aria-label]`/`role` on the host lands on a generic element or is not forwarded | typed input (`[ariaLabel]`, `[label]`, ...) |
| `sol-button` | `id` is applied to the **host**; the inner `<button>` has no id; host is not focusable | focus via `@ViewChild(.., {read: ElementRef})` + `querySelector('button')` |
| `sol-button` | outputs `(buttonClick)`; disabled via `[disabled]`, not the attribute | - |
| `sol-text-input` | no `textInputId` input; auto `id` can collide; clear icon renders only with `[clearSearchAriaLabel]`; field errors need `[errorMessage]` | single `[id]`; set the aria-label input; always give a message |
| `sol-dropdown` | no `[label]` -> announced "Toggle list"; selected state needs the `[optionsValue]` key on the selection object; `ariaLabel` only in typings | `[label]`; build the selection with the key |
| `sol-chip-group` | no ARIA input at 1.126 (its `label` input is the tag-object key for chip text, not a name); **1.209 adds `[chipGroupAriaLabel]`, see 2a** | 1.126: wrap in `<div role="group" [attr.aria-label]>`; 1.209+: `[chipGroupAriaLabel]` |
| `sol-label` | renders a plain `<label>`, no heading semantics; asterisk is `aria-hidden` | `role="heading" aria-level`; `[required]` on the control; `[labelHelpText]` for help |
| `sol-modal` | no `[title]` -> name "Modal"; `aria-describedby` always = whole body; `manageInitialFocus` / `useAlertDialogRole` typings-only; type `error`/`warning` gets `role="dialog"` (alertdialog only with `useAlertDialogRole`); `solModalService.close()` closes only the last-opened dialog | see I6; capture your own `dialogRef` |
| `sol-modal-header` | projected content is yours; it must itself be a heading | `<h2>` |
| `sol-inline-notification` | persistent internal live region; `*ngIf` destroys it | `[show]` |
| `sol-grid` | forces `suppressCellFocus:false`, `ensureDomOrder:true`, `suppressColumnVirtualisation:true`; ships a default Tab-into-cell `suppressKeyboardEvent` (a colDef-level one replaces it); manages `aria-sort`/names on native headers; `headerAriaLabel` is not an option | see I10 and [ag-grid.md](ag-grid.md) |
| `[solTooltip]` | opens on `mouseenter focusin`; `appendTo="body"` avoids clipping in scroll containers; `ariaDescribedByDisabled` exists | put it on a focusable element |

### 2a. Changes confirmed in sol-angular 1.209.0 (typings + fesm2022, 2026-12)

The table above was not fully re-verified for 1.209.0, but these rows **are known to have
changed**. Prefer the 1.209 behaviour when that version, or a later one, is installed:

| Component | 1.209.0 behaviour |
|---|---|
| `sol-chip-group` | has `[chipGroupAriaLabel]` (group name) and `[clearAllContextLabel]`; data via `[tagsSource]` + `[primaryKey]` (default `id`); outputs `(tagDeleted)`, `(lastTagDeleted)` (use the latter to move focus after the last chip). No wrapper needed |
| `sol-modal` | named by `[title]` **or** by non-empty custom `sol-modal-header` text (`getDialogLabelId()`); only with neither does it fall back to a generic name. New inputs `[ariaDescribedby]` and `[closeAriaLabel]`, so the body is no longer forced as the description |
| `sol-button` | public `setFocus()` focuses the inner native button (no `querySelector('button')` needed) |
| `sol-dropdown` | `[ariaLabel]` is in the manifest too; without `[label]`/`[ariaLabel]` it is named by a generic default translation |

### 2b. Legacy @niceltd/sol 16.x observations (not verified against typings)

Seen in practice at `@niceltd/sol` 16.x (16.138 to 16.318, with Angular 17, Material 16 or 17,
ag-Grid 31), not verified against typings. Each row comes from a human-authored merged fix;
none was confirmed with a screen reader. Leads for projects still on legacy `@niceltd/sol` only:
confirm in the installed typings first. Do not apply them to `@niceltd/sol-angular`, and do not
assume the same input names exist there.

| Component | Seen at @niceltd/sol 16.x | What to do |
|---|---|---|
| any `sol-*` host | the section 2 rule held here too (16.318.0): raw `role` / `[attr.aria-*]` on the host was removed in favour of the typed input | FIX: typed input |
| `sol-checkbox` | 16.318.0: host carried `role="checkbox"`, `[attr.aria-checked]`, `[attr.aria-label]` next to its own native checkbox; JAWS read name, role and state twice; a checker flag (focusable control inside a role with presentational children) fits the same markup | FIX: drop all three; name via `[ariaLabel]` |
| `sol-numeric-selector` | ^16.224.0: `[ariaLabel]` with the same text as `[label]` made JAWS read the field twice; the fix removed `[ariaLabel]` | FLAG a same-text `[ariaLabel]` next to `[label]`; keep `[label]` |
| `sol-numeric-selector` (spinbutton) | ^16.224.0: Home/End did not jump to min/max; the fix added host `(keydown.home)` / `(keydown.end)` handlers (`preventDefault`, set the model to min/max) | FLAG a spinbutton with no Home/End; documented workaround, prefer a library fix; take the limits from the same source as `[min]`/`[max]` |
| `sol-dropdown`, `sol-date-picker`, `sol-time-picker`, `sol-numeric-selector` | 16.138 to 16.318: `tabindex="0"` on the host put a tab stop on the wrapper before the inner control; two fixes removed it (internals not seen; one fix needed a further focus change) | FLAG `tabindex="0"` on these hosts (I17); remove once the host is confirmed to wrap a native control; a positive tabindex stays I8 |
| `sol-icon` (clickable) | `(click)` / `(keydown.enter)` alone was mouse only. 16.318.0: `[iconClick]` + `[ariaLabel]` made it operable by Enter and Space. ^16.224.0: an `[iconClick]` icon was still not usable by voice control and was replaced by `<sol-button variant="tertiary" [ariaLabel]>` | FLAG: prefer `sol-button`; `[iconClick]` + `[ariaLabel]` only where a button is not possible; never `(click)` alone |
| `sol-modal` (Esc) | ^16.138.0 with Material 16: Esc closed the dialog only with `[allowEscape]="true"` on the `<sol-modal>` template plus `panelClass: 'mat-mdc-dialog-panel'` in the open config, a marker the sol-modal Escape handler checks (per code comment; Material 16 did not add it). `allowEscape` in the open config alone was dropped | FLAG a modal that must close on Esc: check both; documented exception, not a pattern; re-test after a Material upgrade |

## 3. Built-ins to prefer over hand-rolling (I14)

| Hand-rolled | SOL built-in | Note |
|---|---|---|
| search input + clear icon button | `<sol-text-input type="search" [clearSearchAriaLabel]>` | the aria-label input is what renders the clear icon |
| label `<div>` + help `<svg role="button">` | control `[label]` + `[labelHelpText]` | built-in help is focusable and named |
| result / "N items" status div | `sol-omnibar [itemCountLabel]` | announces assertively |
| click-toggled panel | `sol-accordion-group` / `sol-accordion-item [header]` | exposes expanded state |
| custom counter / info text | `[maxLength]` (built-in counter) | no second live region |
| hand-styled button | `<sol-button variant="primary/secondary/tertiary/critical">` | `(buttonClick)`, not `(click)` |
| hover tooltip | `[solTooltip]` | `placement`, `appendTo`, `show()/hide()` |
| dialog header markup | `<sol-modal [title]>` | `<h2>` + dialog name for free |

## 4. Do-not-copy (SOL-specific)

`textInputId` on `sol-text-input`; `[attr.aria-label]` on a `sol-*` host;
`[supportErrorMessage]="false"` on a validated field; `[errorState]` without `[errorMessage]`;
`<sol-inline-notification *ngIf>`; `<sol-modal-header><div class="headerTitle">`;
`role="dialog"` on the `<sol-modal>` host; `headerAriaLabel` in a colDef.

## 5. Theme tokens

SOL exposes CSS custom properties (`--sol-color-text-secondary`, `--sol-color-text-default`,
`--sol-color-icon-default`, `--sol-color-border-focus-default`). Use them instead of new hex
values. A token written as a **class name** (`class="--sol-color-text-secondary"`) styles
nothing: use `style="color: var(--sol-color-text-secondary)"` or a stylesheet rule.
