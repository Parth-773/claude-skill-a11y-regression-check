---
key: angular-material-cdk
packages: ["@angular/material", "@angular/cdk"]
verified-version: null
---
# Angular Material and CDK

Material 15+ uses the MDC-based components (the `MatLegacy*` ones were removed in 17). Material
builds on CDK a11y primitives, so many behaviours below come free *if* the component is used as
intended. Facts here are stable across 15-21, but confirm inputs for the installed version with
`lib-lookup.mjs <selector> --pkg @angular/material`. Many a11y inputs use hyphenated aliases
(`[aria-label]`, `[aria-labelledby]`, `[aria-describedby]`): the lookup prints the alias to bind.

## Material: component notes

| Component | What to check | Fix |
|---|---|---|
| `mat-icon` | sets `aria-hidden="true"` by default: an icon alone names nothing | name the *button*; for a meaningful standalone icon set `aria-hidden="false"` + `aria-label` or add sr-only text |
| `button[mat-icon-button]` / `[matIconButton]` | icon-only, no name | `aria-label` on the `<button>` (it is native, so a plain attribute works) |
| `[matTooltip]` | adds the message as `aria-describedby` (a description, not a name); opens on keyboard focus, not on touch by default | never the only name of an icon button; keep the host focusable |
| `mat-form-field` | `<mat-label>` is the label; `placeholder` is not; `<mat-hint>`/`<mat-error>` are linked through `aria-describedby` | add `<mat-label>`; give every validator a `<mat-error>` message |
| `mat-select`, `mat-autocomplete` | needs a label (`mat-label` in its form field, or `aria-label`/`aria-labelledby` inputs) | as left |
| `mat-checkbox`, `mat-slide-toggle`, `mat-radio-button` | name from projected content; icon-only or empty content needs `[aria-label]` input (on the component, it forwards to the inner input) | typed input, not `[attr.aria-label]` |
| `mat-radio-group` | needs a group name | `aria-labelledby` pointing at the visible group label |
| `MatDialog.open` | config `ariaLabelledBy` (auto-filled by `mat-dialog-title`), `ariaLabel`, `ariaDescribedBy`, `role: 'dialog' or 'alertdialog'`, `autoFocus` (default `'first-tabbable'`; also `'dialog'`, `'first-heading'`, a selector), `restoreFocus` (default `true`) | give the dialog a `mat-dialog-title` (make it an `<h2>`); pick `autoFocus` so a tooltip or help icon is not focused first; set `restoreFocus` to a stable element when the opener will be gone |
| `mat-menu` | trigger gets `aria-haspopup`/`aria-expanded`; arrow keys and focus restore built in | do not add your own key handlers; icon-only trigger needs `aria-label` |
| `mat-tab-group` | `aria-label`/`aria-labelledby` inputs on the group; tab labels must be text | as left |
| `table[mat-table]` | native table semantics; the flex `<mat-table>` element form is weaker | prefer `<table mat-table>`; header cells need text |
| `mat-sort-header` | sets `aria-sort`; `sortActionDescription` input describes the action | localize `sortActionDescription` |
| `mat-paginator`, `mat-datepicker`, `mat-stepper` | built-in labels come from `MatPaginatorIntl` / `MatDatepickerIntl` / `MatStepperIntl` | provide localized Intl classes rather than overriding DOM |
| `MatSnackBar` | announced through `LiveAnnouncer` (`politeness` config); its action is hard to reach by keyboard | never put the only route to a critical action in a snack bar |
| `mat-chip-*` | `mat-chip-listbox` (selection) vs `mat-chip-grid` (input) vs `mat-chip-set` (static) have different roles | pick the one that matches the behaviour; removable chips need a named remove button (`matChipRemove` + `aria-label`) |
| `mat-expansion-panel` | header is a button with `aria-expanded` | do not nest interactive controls in the header |

## CDK primitives (reuse instead of re-implementing)

| Need | Use (`@angular/cdk/a11y` unless noted) |
|---|---|
| one-shot announcement | `LiveAnnouncer.announce(msg, 'polite' or 'assertive')`, `clear()` first for repeats |
| live region that updates with data | `cdkAriaLive="polite"` directive on a persistent element |
| focus ring after programmatic focus | `FocusMonitor.focusVia(el, 'keyboard')` |
| trap focus in a custom overlay | `cdkTrapFocus` (+ `cdkTrapFocusAutoCapture` to restore on destroy) |
| roving tabindex / arrow keys in a list or toolbar | `FocusKeyManager`, `ActiveDescendantKeyManager`, `ListKeyManager` |
| visually hidden text | class `cdk-visually-hidden` (needs `@include cdk.a11y-visually-hidden()` or Material core styles loaded) |
| custom dialog without Material styling | `@angular/cdk/dialog` (`Dialog.open`, same `autoFocus`/`restoreFocus` options) |
| high contrast mode | `HighContrastModeDetector`, `@include cdk.high-contrast()` |

`@angular/cdk/drag-drop` has **no keyboard alternative** built in: any new `cdkDrag`/`cdkDropList`
needs one (move-up/down buttons, or arrow keys with announcements). That is a **FLAG**.

## Do-not-copy

`[attr.aria-label]` on a Material component host when the component has an `aria-label` input;
`mat-icon` inside a button as the only "name"; `matTooltip` as the only name;
`placeholder` as the label; `outline: none` on `.mat-mdc-*` focus indicators;
`autoFocus: false` on a dialog without moving focus elsewhere yourself.
