# Screening checklist

What to look for in **added or changed lines**, grouped by what the developer built. Each item is
**Look for** (what the diff shows) -> **Action** (`FIX` mechanical / `FLAG` judgment / `ASK` needs
an answer) -> **Recipe** (section in [fix-idioms.md](fix-idioms.md)).

The rules hold for any Angular UI library. Examples use SOL (`sol-*`) because that is where they
were learned. For Material, PrimeNG, ng-bootstrap and others, apply the same rule through that
library's own typed input, as listed in its file under [libraries/](libraries/) or found with
`lib-lookup.mjs`. Project-specific values (colour tokens, localization helper, shared helpers) come
from the repo profile's `project` block and its project knowledge file.

This list comes from accessibility defects that NICE teams have already fixed: screen reader,
keyboard, voice-control and zoom/reflow findings. Keyboard-only, JAWS, NVDA and Dragon users
broke on *different* things, so several rules exist because one tool tolerated a pattern that
another did not.

## Route by what changed

| The diff adds / touches ... | Read |
|---|---|
| any UI-library component or directive (`sol-*`, `mat-*`, `p-*`, `ngb*`, `[tooltip]`, internal `cxone-*` ...) | **0** first, then the matching section |
| a button, icon, link, switch, checkbox, input, dropdown | A, F |
| `*ngIf`/`@if`/`@switch`/`@defer` that shows or hides UI, a dialog open/close, a wizard step, a delete flow | B |
| validation, errors, counters, status text, "no results", auto-refresh | C |
| a title, section label, list, table, dialog, widget card | D |
| a data grid (ag-Grid, `sol-grid`, `p-table`, `mat-table`), column defs, cell renderers, headers | E |
| a chart | E5 |
| `.scss` / `.css` / inline `style=` with colours, outlines, widths, heights | G |
| any new user-facing string used as aria text | H |

## 0. Library first (every library component in the diff)

- Look the component up (SKILL.md Step 2) and confirm the **input** you need exists before
  writing any ARIA. A typed accessibility input on the component always beats a raw attribute on
  its host. Add it only where it is the control's only naming route: a typed aria label with the
  same text as the control's visible label input can make a screen reader read the field twice (A).
- Raw `[attr.aria-*]` / `[attr.role]` / `role=` on a custom-element host (`<sol-x>`, `<p-x>`,
  `<mat-select>`, `<cxone-x>`) usually lands on a wrapper or is not forwarded at all. **FIX** to
  the typed input (`[ariaLabel]`, `[label]`, `[aria-label]` alias, `ariaLabelledBy`, ...). If the
  component has no such input, do not improvise: check the library file's limits table, then
  **ASK**. Attribute-selector components on native elements (`button[mat-button]`,
  `button[pButton]`) are different: a plain `aria-label` on the native element is correct.
- Before hand-rolling a counter, search clear button, label + help icon, disclosure, result
  count, tooltip, dialog header or button style, check whether the library already ships one
  (I14). Hand-built versions caused several screen-reader and Dragon defects.

## A. Names, labels, instructions

| Look for | Action | Recipe |
|---|---|---|
| Icon-only button (`sol-button [icon]`, `mat-icon-button`, `p-button [icon]`, `<button><i class=...>`) with no text and no name | FIX when the meaning is evident from the icon, tooltip or neighbouring text; else ASK | I1 |
| Repeated per-row controls (edit, delete, more-actions, toggles, checkboxes) all named the same | FIX: include the row's name; FLAG if no row name is available | I1 |
| Form control with no label: placeholder only, or a sibling `<div>` acting as the label (`sol-text-input` without `[label]`, `mat-form-field` without `<mat-label>`, `p-select` without `inputId`/`ariaLabelledBy`) | FIX: move the visible text into the library's label mechanism | I1 |
| A visible label linked by `aria-labelledby` on a *wrapper* (an app component host or a `div`) instead of the control | FIX: pass the visible text to the inner control's label input | I1 |
| Name differs from visible text, or omits part of it ("Override Range" visible, "Upper bound" announced) | FIX (label in name: voice control targets the visible words) | I1 |
| Required indicator drawn as a lone `*` with no programmatic link | FIX: the control's `required` input; for custom groups, compose group label + required text with `aria-labelledby` | I1 |
| Placeholder is the only instruction | FIX: visible instruction element + `aria-describedby`, and a real name | I1 |
| The same static `id` (or `checkboxId`, `toggleId`, `inputId`) on something rendered more than once (rows, renderers, stacked dialogs, repeated widgets) | FIX: instance-scoped id | I2 |
| Two id mechanisms bound on one control; an id input the component does not have | FIX: keep the one the typings list | I2 |
| `document.getElementById(...)` in a component that can be open twice | FIX: scope the lookup to the component | I2 |
| A hand-made button with hard-coded colours where a library button variant exists | FIX | I12 |
| A control given both a visible label input and an aria label input with the same text | FLAG: remove the aria input; JAWS read the field twice. Keep the aria input when the visible label is turned off and it is the only name | I1 |
| `aria-label` / `aria-labelledby` / a typed name input that ends up on an element with no role (`div`, `span`, a tab-group or other wrapper host) | FIX when visible text or an inner control already names it, the value can become real text (a count badge), or the element is a wrapper around one control: move the name to the inner control or into text, or remove it. FLAG when it is unclear what the element is for: give it a role that supports naming (`role="region"` pointing at a visible heading) or remove it | I16 |

## B. Keyboard and focus

| Look for | Action | Recipe |
|---|---|---|
| A `*ngIf`/`@if`/`@switch` swap, step change or panel close that removes the focused element, with no `.focus()` afterwards | FIX when the target is obvious (the control that caused it, the first field, the container); FLAG when timing is uncertain | I7 |
| Dialog, menu or confirm-delete close with no explicit focus destination, or a library dialog whose `restoreFocus`-style option was turned off | FIX: restore to the opener if it is still connected, otherwise a stable control (list container, "New" button) | I7, I6 |
| `.focus()` on a custom-element host, or on a `@ViewChild` without `{ read: ElementRef }` | FIX: focus the inner native element | I7 |
| `setTimeout(..., 0)` used to wait for a render or a dialog open | FLAG: prefer the dialog's `afterOpened()`, or `requestAnimationFrame` after `detectChanges()`, or `afterNextRender` (Angular 16+); keep a comment on any fixed delay | I7 |
| Programmatic focus into a dialog that fights the library's auto-focus (a help icon now first in DOM order fires a tooltip on open) | FLAG | I6 |
| `role="button"` (or a click-only `<div>`/`<span>`/`<svg>`) without `tabindex="0"` and both Enter **and** Space handling | FIX: prefer a native `<button>`; otherwise add `tabindex`, both keys, and `preventDefault` on Space | I8 |
| A library icon component made clickable with `(click)` / `(keydown.enter)` on its host, or only through the icon's own click input | FLAG: two fixes seen. Use the icon's own activation input (if it renders a real button) plus a name, or replace it with the library's button with a name. Prefer the button where voice control must target it | I8, I14 |
| A hand-built rating, segmented or radio-like widget (visually hidden native radios, spans, glyphs) | FIX when the widget is new or changed in the diff, is plain markup you own (spans, divs, glyphs) and has no library control to use: rebuild it with the I15 recipe. FLAG when it is in code the diff did not touch, wraps a library control, or its behaviour is unclear. Recipe: `role="radiogroup"` linked to its visible label, text for each option, one Tab stop with Arrow/Home/End moving the choice, focus ring drawn on the visible glyph | I15, I8 |
| `(keydown)` that tests only `Enter`; `(click)` on a child span while the focusable parent has no handler | FIX | I8 |
| A nested button inside a `role="button"` row that also triggers the row action | FIX: ignore events that originate in the nested control | I8 |
| `tabindex="0"` on a `p`/`span`/`h*` with no role and no handler | FIX: remove it. If it hosts a truncation tooltip, FLAG (keyboard access to the tooltip would be lost) | I8 |
| Positive `tabindex`, or `tabindex="-1"` on something users must reach | FIX | I8 |
| `tabindex="0"` on a library host (`sol-*`, `p-*`, `mat-*`) that already wraps a focusable native control | FIX: remove it; the host becomes an extra Tab stop in front of the inner control | I17 |
| Hover-only tooltip/popover (`mouseenter:mouseleave` triggers, `pTooltip` with hover-only events, a popover on a `div`) | FIX: put the tooltip on a focusable element and enable focus triggers | I8 |
| Drag-only or resize-only widgets (`draggable="true"`, `cdkDrag`, `pDraggable`, gridster) | FLAG: needs a keyboard alternative | I8 |
| `flex-*-reverse` or `order-*` around focusable elements | FLAG: DOM order must match visual order | I8 |
| Custom keydown that moves focus inside a grid cell | FLAG | I10 |
| `outline: none/0` with no `:focus-visible` replacement | FIX | I12 |

## C. Announcements (live regions, errors, state)

| Look for | Action | Recipe |
|---|---|---|
| `*ngIf`/`@if`/`@switch`/`@defer` on or around an element with `aria-live`, `role="status"` or `role="alert"` | FIX: keep it mounted and change its content. Freshly inserted elements announce only on insertion | I3 |
| A library notification/toast/message component (`sol-inline-notification`, `p-toast`, `p-messages`, `ngb-toast`) behind `*ngIf`/`@if` when it has a show/visible input | FIX: use the input (`[show]`, `[visible]`) | I3 |
| Count, progress, "no results", "N selected" or zoom-level text that changes with no announcement | FIX: persistent sr-only live element (or the library's own count announcer); hide the visible duplicate from AT while announcing | I3 |
| Timer, auto-refresh or background completion with no announcement | FIX: the project's announcer (usually CDK `LiveAnnouncer`) | I3 |
| Error state with no message (`[errorState]` without `[errorMessage]`, `mat-form-field` validator with no `<mat-error>`, red border only); a hand-built red `role="alert"` div beside the field | ASK for the message text (wording, localization), then FIX | I4 |
| Error reasons held only in a boolean (`displayRedBorder`) | FLAG: needs a reason-to-message mapping | I4 |
| A per-keystroke info message or custom counter on a field that also uses the library's own counter | FIX: rely on the built-in counter (`[maxLength]`) | I4 |
| Selected / expanded / sorted / pressed state shown only visually | FIX with the control's own input (`ariaExpanded`, `aria-pressed`, `aria-selected`, an accordion component) | I9, I1 |
| A dropdown whose selection object lacks the key named by its value-key input (selected state never announced; SOL `[optionsValue]`) | FIX | I1 |
| Info icon marked `aria-haspopup="dialog"` / `role="button"` that only shows a tooltip | FIX: `role="img"` + `aria-label`; keep `haspopup` only when it opens a real dialog | I8 |
| Route changes that should update the document title | ASK unless the project has a title service or `TitleStrategy` (profile `project.notes`) | - |

## D. Structure and semantics

| Look for | Action | Recipe |
|---|---|---|
| A visually styled title or section label (`<div class="title">`, `sol-label`, `<span>`) that is not a heading | FIX: real `<h1>`-`<h3>` or `role="heading" aria-level`. Take the level from neighbouring pages; ASK if the page has no precedent | I5 |
| Heading levels that skip or contradict the visual hierarchy | FIX | I5 |
| A dialog with no accessible name (`sol-modal` without `[title]`, `MatDialog` without `mat-dialog-title`/`ariaLabel`, `NgbModal` without `ariaLabelledBy`, `p-dialog` without `header`) | FIX | I6 |
| Custom dialog header content that is a `div`/`h6` | FIX: make it an `<h2>` | I5, I6 |
| `role="dialog"`/`aria-labelledby`/`aria-modal` put on a library dialog's host component | FIX: remove it; the library sets them on its own container | I6 |
| Dialog title read before it is set (data read late in `ngOnInit`) | FLAG | I6 |
| Stacked dialogs (picker over a wizard) | FLAG: parent dialog's `aria-describedby`/`role` restoration | I6 |
| Inline confirmation card or popup acting like a dialog | FIX: `role="dialog"` + unique `aria-labelledby` (modal vs non-modal is a decision: ASK if unclear) | I6 |
| `<li>` outside `<ul>`/`<ol>`; `role="group"` on top of a native list; repeated sibling `div`/`span` rows with typed `- ` bullets (a list in appearance only) | FIX: native `ul`/`li`, or `role="list"`/`role="listitem"` with the typed bullet `aria-hidden` | I9 |
| A set of related radios with no group name (visible text beside them only, not tied to the group) | FLAG: native `<fieldset>` + `<legend>`, or `role="radiogroup"` + `aria-labelledby` on the visible label | I15, I9 |
| Single-choice selectable list shown only visually | FLAG: listbox/option pattern (or CDK listbox / library listbox) | I9 |
| `<p>` used as a layout row inside a fixed-height box | FIX: `div`/`span` (clips under text-spacing overrides) | I12 |
| A second `<main>` / `role="main"` in a routed component | FIX: remove it; the shell owns the landmark | - |
| Iframe with an empty `title` | FIX: descriptive title | - |

## E. Grids and charts

1. **Use the project's grid helper** if the profile lists one (`project.sharedA11yHelpers`).
   **FIX** raw configurations when the helper applies. Library-level rules:
   [libraries/ag-grid.md](libraries/ag-grid.md). (I10)
2. **Actions column** (more-actions / edit / delete): a visible, localized header (not `''`),
   Enter reaching the inner control, and row-specific names. **FIX** when a helper exists;
   **FLAG** a new renderer. (I10)
3. **Tab/arrow model:** `tabToNextCell: () => null`, `suppressKeyboardEvent` on Tab and
   `suppressCellFocus: true`, header callbacks (`tabToNextHeader`, `navigateToNextHeader`) that
   rewrite `nextHeaderPosition` (header Tab stops) all change who can reach what. All **FLAG**. (I10)
4. **Headers:** sortable columns use the grid's native header (it manages `aria-sort` and the
   name). A custom header brings Dragon/JAWS regressions unless it reuses a shared one. Never put
   `aria-sort` on a `role="button"`. A blank header name is a defect. **FLAG** new header
   renderers. (I10)
5. **Charts:** a decorative chart whose value is visible as text gets a wrapper `aria-hidden`
   (never on the `<canvas>`). Anything informative uses the project's chart-a11y service or the
   library's own a11y option ([libraries/charts.md](libraries/charts.md)). **FLAG** a new
   informative chart with neither. (I11)
6. `rowSelection` set on a grid whose actions never read the selection exposes a "selected" state
   with no behaviour: **FLAG**. Grouped (tree) grids need arrow-key expand/collapse: **FLAG**.
7. A third copy of an AT-specific grid workaround (select-all header, group-icon glyphs) is a
   shared-helper candidate: **FLAG**. (I10)
8. HTML inside grid context-menu item names renders as literal text; use plain text. **FIX**.
9. A cell whose whole content is a click target that navigates or opens a dialog, with no role
   exposed (JAWS reads only the name). ag-Grid's per-column `cellAriaRole` (`link` navigates,
   `button` opens a popup or dialog) is one option, but it replaces the `gridcell` role, so
   **FLAG**, do not auto-fix. (I10)

## F. Voice control (Dragon)

Dragon matches what the user *says* against the control's accessible name, so it fails in ways
that look fine to a mouse or a screen reader.

- The accessible name must contain the **visible** text (A). A label hidden with `display:none`
  and replaced by an `aria-label` weakens the match: prefer rendering the library's label. If a
  design genuinely needs it hidden, **FLAG** it.
- Identical names on every row ("More actions", "Edit") leave Dragon unable to pick one: include
  the row's name (I1).
- Blank column headers, icon-only buttons and tooltip-only controls are invisible to voice
  commands: give them names (A, E2).
- Wrapper hosts that carry the name instead of the inner control are a repeat offender (A, E4).

## G. Visual: contrast, focus ring, zoom, reflow, text spacing

| Look for | Action | Recipe |
|---|---|---|
| A new hard-coded grey/hex text or icon colour, or one of the project's known failing values (project knowledge file) | FIX: use the library's or project's contrast-safe token | I12 |
| A theme token written as a **class name** (`class="--sol-color-text-secondary"`) | FIX: `style="color: var(--token)"` or a stylesheet rule | I12 |
| New focus styling that a global outline stripper may override (check `project.focusStyles`), or on `overflow:hidden`/transformed containers | FIX with the project's focus mixins; FLAG the `::after` overlay technique | I12 |
| Fixed `width: Npx` / `height` / `max-height` inside a dialog or page that must reflow at 320 CSS px / 200-400% zoom | FIX: `max-width: 100%`, `flex-wrap`, `max-height: min(Npx, 70vh)` + `overflow-y: auto` | I12 |
| Status conveyed by colour alone (active/incomplete/complete) | FLAG: add text, an icon or a pattern | I12 |
| An sr-only class used where it is not defined (check `project.srOnlyClass`) | FIX: define or import it the way the project does | I12 |

## H. Localization of accessibility strings

- Every new user-facing aria string (labels, announcements, error text) goes through the
  project's localization mechanism (`project.localization`: a helper with an English default, a
  translate pipe, `$localize`, i18next), **not** a bare literal. **FIX** when the component already
  uses that mechanism. For key-only mechanisms (`'users.delete' | translate`), use a new key and
  report its English text, so the key can be added to the resource files (SKILL.md Step 4).
- If the component does not use it: do not add a new mechanism and do not ASK. Follow the file's
  existing pattern, and add one line under "Next steps" in the report saying which strings need
  localizing.
- Adding keys to resource files outside the component (`.language`, `.json` translation files,
  `.xlf`) is a bulk edit: **ASK once**, then mirror the neighbouring entries. (I13)
- Check whether the helper substitutes placeholders; some (`getLocalizationString` in ClearView)
  do not.
- JAWS verbalizes punctuation: no hyphens or symbols in aria text ("Read only", not "Read-only").

## Do-not-copy list (legacy patterns still found in NICE codebases)

Neighbouring code is not proof that a pattern is right. If the diff copies one of these, fix the
copy and do not propagate it:

- `[attr.aria-label]` on a library component host that has a typed name input.
- A design token used as a class name; new hex colours where a token exists.
- An error state with no message; `[supportErrorMessage]="false"` (or equivalent) on a validated field.
- Notification/live-region elements behind `*ngIf`/`@if`/`@defer`.
- `div` dialog titles; `role="dialog"` on a library dialog's host.
- `tabindex="0"` on static text; hover-only tooltips; `outline: none` without a replacement.
- `headerAriaLabel` in a colDef; `aria-sort` on a `role="button"`.
- Hard-coded English aria literals where a localization mechanism is available.
- Positive `tabindex` (`"1"`, `"2"` ...) to order header buttons.
- `tabindex="0"` on a library host that wraps a focusable native control.
- A naming attribute or typed name input on a tab group or other container with no role.
- A visible label input plus an aria label input with the same text on one control.
- Hand-written `role="checkbox"` / `aria-checked` on a library checkbox host that renders its own native checkbox.
- Library-specific entries: see the "Do-not-copy" section of each file in [libraries/](libraries/).
