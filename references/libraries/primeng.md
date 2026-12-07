---
key: primeng
packages: ["primeng"]
verified-version: null
---
# PrimeNG

PrimeNG documents an "Accessibility" section per component on its website. That is online and
version-specific. Locally, rely on `lib-lookup.mjs <selector> --pkg primeng`, which lists the real
inputs. Most PrimeNG components expose **`ariaLabel`** and **`ariaLabelledBy`** inputs, and form
components take an **`inputId`** so that a native `<label for>` can reach the inner input.

**Renames in 18+:** `p-dropdown` -> `p-select`, `p-calendar` -> `p-datepicker`,
`p-inputSwitch` -> `p-toggleswitch`, `p-overlayPanel` -> `p-popover`, `p-sidebar` -> `p-drawer`
(old names may remain as deprecated aliases). Use the names the installed version lists.

| Component | What to check | Fix |
|---|---|---|
| `p-button` / `button[pButton]` icon-only | no name | `ariaLabel` input on `p-button`; plain `aria-label` on a native `<button pButton>` |
| form controls (`p-select`, `p-inputnumber`, `p-datepicker`, `p-multiselect`, `p-checkbox`, `p-toggleswitch`, ...) | label not associated | visible `<label [for]="id">` + `inputId="id"`, or `ariaLabelledBy`; `ariaLabel` only when no visible label exists |
| `p-dialog` | name from `header`. With a custom header template (`pTemplate="header"` / `#header`), the template must carry the label id: in 21.x the dialog exposes it as `ariaLabelledBy` in the template context. Also `closeAriaLabel`; `focusOnShow`, `focusTrap`, `closeOnEscape`, `modal`. No focus restore to the opener on hide (21.x) | use `header`, or `<ng-template pTemplate="header" let-titleId="ariaLabelledBy"><h2 [id]="titleId">...</h2></ng-template>`; localize `closeAriaLabel`; restore focus in `(onHide)` yourself |
| `p-toast` | needs `MessageService` provided; messages arrive via `MessageService.add()`, not by mounting the element | keep one `<p-toast>` mounted (often app-level); if removing a local `*ngIf` could break the provider setup, FLAG instead of editing |
| `[pTooltip]` | `tooltipEvent` (`hover` / `focus` / `both`); verify what `hover` does for keyboard focus in this version | on focusable hosts set `tooltipEvent="both"` unless verified; never the only name |
| `p-table` | native table; `pSortableColumn` sets `aria-sort`; row selection checkboxes need names (`p-tableCheckbox` / `p-tableHeaderCheckbox` aria inputs, verify) | non-empty header text for every column |
| `p-toast`, `p-message(s)` | live region built in | keep the host mounted; do not wrap in `*ngIf`/`@if` |
| `p-menu`, `p-tieredMenu`, `p-contextMenu` | menu roles and arrow keys built in | menu items must have `label` text; icon-only items need `ariaLabel` (verify) |
| `p-tree`, `p-treeTable` | tree keyboard built in | node labels must be text |
| drag-drop (`pDraggable`, `p-orderList` drag) | pointer-only | **FLAG**: provide buttons or keys (orderList has move buttons) |

Theming (`@primeng/themes` / `@primeuix/themes`): adjust colours through design tokens, not
per-component overrides, and check that custom presets keep 4.5:1 text and 3:1 focus-ring
contrast.
