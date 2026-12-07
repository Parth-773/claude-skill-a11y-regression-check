---
key: bootstrap-angular
packages: ["@ng-bootstrap/ng-bootstrap", "ngx-bootstrap", "bootstrap"]
verified-version: null
---
# ng-bootstrap, ngx-bootstrap and plain Bootstrap CSS

Two unrelated Angular wrappers around Bootstrap markup. Their APIs changed a lot between major
versions (ng-bootstrap 14 rewrote the accordion as directives, for example), so confirm every
input with `lib-lookup.mjs <selector> --pkg <package>` before using a row below. Where a row says
"verify", check the typings or the `fesm` bundle of the installed version. If you still cannot
tell, the item is an **ASK**, not a guess.

## ng-bootstrap (`ngb*`)

| Component | Behaviour / what to check | Fix |
|---|---|---|
| `NgbModal.open(content, options)` | options `ariaLabelledBy`, `ariaDescribedBy` (verify), `backdrop`, `keyboard`; initial focus goes to the element marked `ngbAutofocus`, otherwise the first focusable element or the window (verify); focus returns to the element focused before open | always pass `ariaLabelledBy` pointing at the modal title (an `<h2>` or `<h4 class="modal-title">` with an id); mark the intended first field `ngbAutofocus` |
| `[ngbTooltip]` | default `triggers="hover focus"`; while open it adds `aria-describedby` to the host | host must be focusable; it describes and does not name |
| `[ngbPopover]` | default `triggers="click"`; content is not announced automatically | for help text prefer a tooltip or an inline description; if the popover holds controls, manage focus into it |
| `ngbDropdown` | `ngbDropdownToggle` gets `aria-expanded`; arrow-key navigation needs items marked `ngbDropdownItem` | mark every menu item `ngbDropdownItem`; icon-only toggle needs `aria-label` |
| `ngbNav` | `roles` input (`'tablist'` default, or `false`) drives tab semantics | use `false` when the nav is page navigation, not tabs |
| `ngb-accordion` (<=13) / `ngbAccordion` (14+) | header buttons expose `aria-expanded` | do not nest interactive controls in the header |
| `ngbTypeahead` | combobox ARIA built in; result count announced through ngb's `Live` service | give the input a real label; do not add a second live region |
| `ngb-datepicker` / `ngbDatepicker` popup | grid keyboard built in; the toggle button is yours | icon-only toggle `<button>` needs `aria-label` |
| `ngb-pagination`, datepicker labels | strings come from `@angular/localize` (`$localize`) in v10+ | translate through the app's localize setup, not by DOM edits |
| `ngb-toast` | `ariaLive` input (verify default) | keep it mounted while visible; do not use for errors that need action |

## ngx-bootstrap

| Component | Behaviour / what to check | Fix |
|---|---|---|
| `BsModalService.show(component, config)` | `ModalOptions`: `ariaLabelledBy`, `ariaDescribedby` (note lowercase b), `focus`, `keyboard`, `ignoreBackdropClick` (verify); focus restore to the opener is not reliable | pass `ariaLabelledBy`; capture the opener and restore focus in `onHidden` yourself |
| `[tooltip]` | default triggers hover + focus (verify) | focusable host |
| `[popover]` | click trigger; content not announced | as ngbPopover |
| `bsDropdown` | `dropdownToggle` sets `aria-expanded`; arrow-key navigation is limited (verify) | **FLAG** custom keyboard work; do not hand-roll a menu |
| `accordion-group` | heading rendered as a button with `aria-expanded` (verify per version) | as ngb |
| `typeahead` | ARIA support varies by version | look it up; **ASK** if the combobox pattern is incomplete |

## Plain Bootstrap CSS (`bootstrap` package, markup written by hand)

The CSS gives no behaviour. A `.dropdown`, `.modal`, `.collapse` or `.nav-tabs` written by hand
needs every ARIA attribute, key handler and focus move done in the component. Prefer an Angular
library component (ng-bootstrap/ngx-bootstrap/the design system) when one exists. Bootstrap's
`.visually-hidden` (v5) / `.sr-only` (v4) class works when the Bootstrap CSS is loaded globally.
Bootstrap's default `.text-muted` and some `.btn-outline-*` colours fail 4.5:1 on white in v4;
check contrast before using them for text.
