# Fix idioms

Recipes taken from accessibility fixes that NICE teams have already shipped. Two things to know
before you use them:

- **Syntax is shown for SOL.** The idiom (name through a typed input, keep live regions mounted,
  restore focus to a connected opener...) holds for every library. Translate the syntax through
  the library's file in [libraries/](libraries/): for example `[ariaLabel]` on `sol-button` becomes
  `aria-label` on `button[mat-icon-button]` or `ariaLabel` on `p-button`, and `sol-modal [title]`
  becomes `mat-dialog-title`, `NgbModal` `ariaLabelledBy` or `p-dialog header`.
- **Cited files are ClearView precedents** (paths relative to `ClearView Source/src/`). In another
  repo, follow that repo's precedent first: `project.precedents` in the profile, or
  `git grep` the idiom (`LiveAnnouncer`, `aria-live`, `restoreFocus`, `nextInstanceId`). Use the
  cited ClearView code only as the pattern to reproduce. Match the style of the local file, and
  do not introduce a new convention when the repo already has one.

Before using any recipe on a library component, confirm the input exists (SKILL.md Step 2).

**Contents:** [I1 names](#i1-accessible-names-labels-instructions) ·
[I2 ids](#i2-instance-scoped-ids) · [I3 live regions](#i3-live-regions-and-announcements) ·
[I4 errors](#i4-field-errors-validation-counters) · [I5 headings](#i5-headings) ·
[I6 dialogs](#i6-dialogs) · [I7 focus](#i7-focus-management) ·
[I8 keyboard](#i8-keyboard-operability-of-custom-elements) · [I9 lists](#i9-lists-listboxes-states) ·
[I10 grids](#i10-grids-ag-grid-through-sol-grid) · [I11 charts](#i11-charts) ·
[I12 CSS](#i12-css-contrast-focus-ring-reflow-text-spacing) · [I13 localization](#i13-localization-of-a11y-strings) ·
[I14 built-ins](#i14-prefer-the-librarys-built-in-over-hand-rolling) ·
[I15 radio groups](#i15-custom-single-select-widgets-as-native-radio-groups) ·
[I16 naming on generic](#i16-no-naming-attribute-on-a-generic-role-element) ·
[I17 host tabindex](#i17-no-tabindex-on-a-library-host-that-wraps-a-focusable-control) ·
[Legacy SOL 16.x](#legacy-niceltdsol-16x-seen-in-practice-not-verified-against-typings)

---

## I1. Accessible names, labels, instructions

**Typed SOL inputs, never raw host attributes.**

```html
<!-- icon-only: name via the input -->
<sol-button variant="tertiary" [icon]="editIcon" [ariaLabel]="editLabel"></sol-button>

<!-- visible text goes into SOL's [label], so voice control and screen readers agree -->
<sol-dropdown [label]="amountLabel || defaultAmountLabel" ...></sol-dropdown>
```

- Row-specific names (per-row edit / more-actions / toggle), see
  `app/cxone/admin/cxone-etl-data-feed/actions-cell/data-feed-actions-cell-renderer.component.ts`:
  `getLocalizationString('Action_Menu_For', 'Action menu for {0}').replace('{0}', feedName)`.
  Repeated form rows (every row has "URL", "Delete"): suffix the row number or the row's own value
  to **every** control's name, keep the shared text first (I13 label in name), and make the ids
  row-scoped too (I2).
- Hand-added `role`, state (`[attr.aria-checked]`) or `[attr.aria-label]` on a library host that
  renders its own native control (checkbox, button) exposes the control twice: read twice by JAWS,
  and ARC flags a focusable element inside a role with presentational children. **FIX:** remove
  the host role and state, pass the name through the typed input (`[ariaLabel]`).
- Visible `[label]` plus an `[ariaLabel]` with the same text on one field: the field was read twice
  by JAWS. Keep `[label]`, drop `[ariaLabel]`. **FLAG** (mechanism not confirmed; seen at legacy
  16.x, see the legacy section).
- A typed name input is only right if the component forwards it to an element whose role allows a
  name. If it lands on a generic host, remove it or name a role-bearing element instead (I16).
- Visible label wiring through wrappers: thread `@Input() label` through the wrapper (see
  `app/reusables/interval-selector/interval-selector.component.html`) instead of putting
  `aria-labelledby` on the wrapper host. Help text: `[labelHelpText]` (SOL renders an accessible
  info control) instead of a hand-built `<svg role="button">`.
- A component with **no** name input at the installed version: wrap it,
  `<div role="group" [attr.aria-label]="...">`. Example: `sol-chip-group` at 1.126 (see
  `Read_Only_Group` ("{0}, Read only") in `app/cxone/admin/cxone-objectives/cxone-objectives.component.html`).
  From 1.209 it has `[chipGroupAriaLabel]`; use the input, because a wrapper would create a nested
  duplicate group. Always check the lookup before choosing the wrapper.
- Required + group context folded into one name for custom controls, from
  `app/wallboards/cxone-wallboards/reusables/cxone-widget-settings-modal/cxone-widget-settings-modal.component.html`:
  ```html
  <div role="group" aria-labelledby="metric-selector-label">
    <div class="section-label section-label--required" aria-hidden="true">...</div>
    <span id="metric-selector-label" class="sr-only">{{Metric}}, {{Required}}</span>
  ```
  Several ids may be chained: `aria-labelledby="date-and-time-group-label date-range-required-label"`
  (`app/wallboards/cxone-wallboards/reusables/cxone-settings-groups-step/cxone-settings-groups-step.component.html`).
  **Gotcha:** the element that owns the referenced id must sit under the *same* `*ngIf` condition
  as the group that references it, or the reference dangles.
- Do not rely on a nested `<label>` wrapper for checkbox groups: give each `sol-checkbox` its own
  `[ariaLabel]` (JAWS does not resolve nested-label association reliably; NVDA does).
- Placeholder-only fields: add a visible instruction element and
  `[aria-describedby]="'emailInputInstructions'"` plus a real `[ariaLabel]`
  (`app/cxone/admin/cxone-objectives/cxone-objectives.component.html`).
  A placeholder added as the only visible hint ("Select a date") names the action, not the
  expected format, and disappears once the user types. When a format must be shown, **FLAG** and
  prefer persistent hint text linked with describedby.
- `sol-dropdown` selected state: the object bound to `selection`/`ngModel` must carry the key named
  in `[optionsValue]`; see `uniqueDropdownId` in
  `app/dashboard/cxone-dashboard/dashboard-header/dashboard-header.component.ts`.
- Without any `[label]`, JAWS reads the dropdown's built-in default text ("Toggle list"). Do not
  replace a static name with an optional `[label]` that can be left unset.

## I2. Instance-scoped ids

```ts
private static nextInstanceId = 0;
public readonly searchInputId = `metric-selector-search-${MetricSelectorComponent.nextInstanceId++}`;
```
(`app/reusables/metric-selector/metric-selector.component.ts`; same file has `getOwnElementById`,
which scopes lookups to the component's own element.)

- `[id]` / `[checkboxId]` / `[toggleId]` bound, never static strings, on anything repeatable.
  Example: `id="delete-btn"` inside an `*ngFor` row becomes `[id]="'delete-btn-' + i"`.
- The disambiguating value must be genuinely unique: items that are not saved yet often share an
  id of `0` - use the list index or a `?? 'new'` fallback. In ag-Grid renderers use
  `params.node.rowIndex` and verify it is defined (a wrong property produced the literal id
  `toggle-idundefined`).
- `sol-text-input`: one `[id]` only. Its auto-generated id can collide across stacked dialogs, and
  a static `id=` attribute plus the `id` input double-binds. `textInputId` is not an input.
- `sol-button`: the `id` lands on the host, not on the inner `<button>` (see I7).

## I3. Live regions and announcements

Pick by lifetime:

1. **Persistent sr-only element, content updated** (state of a component) - never behind `*ngIf`,
   `@if`, `@switch` or `@defer`:
   ```html
   <div #searchResultsAnnouncement aria-live="polite" aria-atomic="true" role="status" class="sr-only"></div>
   ```
   ```ts
   this.renderer.setProperty(this.announcement.nativeElement, 'textContent', text);
   ```
   (`app/reusables/metric-selector/metric-selector.component.{html,ts}`, `announceSearchResults`.)
   While it speaks, mark the visible duplicate ("No results") `aria-hidden` so it is not read
   twice, and clear the announcer when the filter is emptied.
2. **Persistent span with interpolated text** (a value that changes with no DOM change, e.g. zoom):
   `<span class="sr-only" aria-live="polite" aria-atomic="true">{{zoomAnnouncement}}</span>`
   (`app/cxone/admin/cxone-etl-reporting-set/components/tree-builder/tree-builder.component.html`).
3. **`LiveAnnouncer`** for a one-shot message or an async/timer completion:
   ```ts
   private readonly liveAnnouncer = inject(LiveAnnouncer);
   this.liveAnnouncer.clear();
   this.liveAnnouncer.announce(this.getLocalizationString('Content_Updated', 'Content updated'));
   ```
   (`app/cxone/admin/cxone-etl-recalculation/cxone-etl-data-recalculation/cxone-etl-data-recalculation.component.ts`.)
4. **`<sol-inline-notification [show]="flag">`**, not `*ngIf`. SOL keeps the live region inside
   the component; `*ngIf` destroys it.
5. A `role="alert"` element that is created fresh is only announced at insertion. It will not be
   re-read when the user returns to the field: associate field errors with the field (I4).
6. SOL's own announcers: `sol-omnibar` result count (`[itemCountLabel]`, assertive) replaces a
   hand-rolled `role="status" *ngIf` count.

## I4. Field errors, validation, counters

```html
<sol-text-input
  [errorState]="!validationFlags.nameUnique || !validationFlags.nameLength"
  [supportErrorMessage]="true"
  [errorMessage]="getMetricNameErrorMessage()" ...>
```
(`app/cxone/admin/cxone-manage-metrics/cxone-manage-metrics.component.{html,ts}`.)

- `errorState` alone is a red border for sighted users only; SOL needs `[errorMessage]` for the
  announcement and the `aria-describedby` link. The message getter returns the highest-priority
  reason first (required -> format -> uniqueness -> ...); multi-reason inputs track a reason per
  input (`rangeInputErrorReason` in `app/cxone/admin/cxone-objectives/cxone-objectives.component.ts`).
- `[required]="true"` on SOL controls so the required state is exposed, with a required-specific
  message.
- Binding `[supportErrorMessage]` reserves a line; collapse the empty gap with
  `::ng-deep .sol-error-message-container:empty { display: none; }`
  (`app/cxone/admin/cxone-objectives/cxone-objectives.component.scss`) and use `min-height`/`align-items: flex-start`, not a
  fixed height, on the row.
- Character limits: use `[maxLength]` and SOL's counter. Adding a per-keystroke `[infoMessage]`
  too makes the screen reader read "N characters remaining" twice.

## I5. Headings

Three accepted forms; choose by what the element is.

- **Page title / section title you own the markup of:** a native heading (`<h1>` for the page
  title - the convention across the admin pages; `<h2>`/`<h3>` for sections) with `margin: 0` in
  the component stylesheet to keep the look.
- **Styled `sol-label` (no heading semantics of its own):**
  `<sol-label role="heading" aria-level="2" [label]="...">` (keep the explanatory code comment as
  in `app/cxone/admin/cxone-objectives/cxone-objectives.component.html`).
- **Widget with no visible heading:** `<span role="heading" aria-level="2" class="sr-only">...</span>`.
- **`sol-modal`:** `[title]` renders an `<h2>` and names the dialog. Custom `<sol-modal-header>`
  content is entirely yours: make it an `<h2>` and zero its margin
  (`app/reusables/assign-tool/sol-cxone-assign-tool/sol-cxone-assign-tool.component.html`).
- Level comes from the page's existing hierarchy; do not skip levels. If there is no precedent,
  ASK.

## I6. Dialogs

- `<sol-modal [title]="title">` - a modal without a title is announced as "Modal". The name and
  `aria-labelledby` are wired by SOL on `mat-dialog-container`; never add `role`/`aria-modal`/
  `aria-labelledby` on the `<sol-modal>` host.
- SOL always points the dialog's `aria-describedby` at the whole body. For dialogs whose body is a
  big grid this makes the screen reader read the grid as the description. The shipped workaround
  (`app/cxone/admin/cxone-etl-reporting-set/components/add-simple-feed-modal/add-simple-feed-modal.component.ts`)
  removes the attribute from `mat-dialog-container` after open and keeps the grid `aria-hidden`
  until data loads. Treat it as a **FLAG**, not something to copy blindly.
- Data the title depends on must exist at first render: bind `[title]` to a method, call
  `cdRef.detectChanges()` after reading dialog data, or set it through
  `solModalService.dialogRef.componentInstance` (see `app/cxone/admin/cxone-etl-data-feed/cxone-etl-data-feed.component.ts`).
- First focus: SOL focuses the first focusable element. If a help icon or tooltip trigger is now
  first, it fires on open. Use `[manageInitialFocus]="false"` and focus the header/search in
  `dialogRef.afterOpened()` (`app/cxone/admin/cxone-manage-metrics/manage-metrics-recalculation-modal/`).
- Escape closes nothing on a library dialog: look up the dialog's escape input in the library
  file for the installed version. A legacy 16.x workaround is in the legacy section; **FLAG**, do
  not copy it without checking the versions.
- Closing: `solModalService.close()` closes only the most recently opened dialog; capture your
  own `dialogRef` when dialogs can stack. Restore focus to the opener only if it is still in the
  DOM: `restoreFocus: trigger?.isConnected ? trigger : true` (pattern in
  `app/wallboards/cxone-wallboards/reusables/cxone-widget-settings-modal/cxone-widget-settings-modal.component.ts`).
- Nested dialogs (picker over wizard): the outer `aria-describedby` is clobbered and JAWS re-reads
  the outer dialog on close. `cxone-widget-settings-modal.component.ts` stashes/restores it
  (`parentDialogAriaDescribedBy`, `ariaRestoreToken`, restore on the opener's `focusout` with a
  fallback timer). **FLAG** any new stacked dialog; do not re-implement silently.
- Inline confirmation card (not a real dialog): `role="dialog" aria-modal="false"
  [attr.aria-labelledby]="confirmDialogTitleId"` with a unique id per instance
  (`nextConfirmDialogId` in `app/wallboards/cxone-wallboards/reusables/cxone-custom-slide-canvas/cxone-custom-slide-canvas.component.ts`).
- **Sonar gotcha:** an HTML comment that contains `role="dialog"` (or other markup) is flagged as
  commented-out code. Word such comments as prose.

## I7. Focus management

Check the profile first: a repo may have a shared focus service, `cdkTrapFocus`, or a key
manager in use (`profile.mjs discover` counts them). ClearView has none of these: its dialogs rely
on `MatDialog`'s own trap and everything else is hand-rolled. Library dialogs mostly restore focus
on their own (`MatDialog`/CDK `restoreFocus`, `NgbModal`). Hand-written restore code is needed only
when the opener is gone or the library does not do it (verify in the library file).

- Programmatic focus on a `sol-*` control needs the inner native element:
  ```ts
  @ViewChild('nextButton', { read: ElementRef }) nextButton: ElementRef<HTMLElement>;
  this.nextButton?.nativeElement?.querySelector('button')?.focus();
  ```
  Without `{ read: ElementRef }` the ViewChild resolves to the component instance and
  `.focus()` silently does nothing. `sol-text-input`: `querySelector('input')`.
- Wait for the render, in order of preference: `dialogRef.afterOpened()` (first open: CDK's
  focus-trap delay overwrites a `setTimeout(0)`), `cdr.detectChanges()` then focus, then
  `requestAnimationFrame`, and only then a documented `setTimeout`.
- Angular 16+ offers `afterNextRender(() => el.focus(), { injector })` (`@angular/core`), which
  runs once after the next render and avoids the timing guess. Where the repo has no precedent
  for it (`profile.mjs discover` -> `focusUtilities.afterNextRender`), propose it as a **FLAG**
  rather than auto-fixing an existing `setTimeout`. It does not replace `afterOpened()` for dialogs.
- Content inside `@defer` does not exist until its trigger fires: do not target it with focus or
  `aria-labelledby`/`aria-describedby` from outside the block.
- Capture what to restore **before** the thing that holds focus detaches (popover trigger, clicked
  card level) and pass it explicitly (`app/wallboards/cxone-wallboards/cxone-wallboards.component.ts`,
  `focusPerformanceRangeButton()` in `app/cxone/admin/cxone-objectives/cxone-objectives.component.ts`).
- After a destructive removal the old trigger is gone: focus a stable element (list container with
  `tabindex="-1"`, the "New" button, the next row). On Cancel, restore the opener. Let the owning
  `(hidden)`/`(closed)` handler clear the "active" state - clearing it first defeats the identity
  guard that restores focus.
- A click that fires on `keyup` falls outside CDK's focus-origin window and loses the visible
  ring: `FocusMonitor.focusVia(el, 'keyboard')` (`app/reusables/metric-selector/metric-selector.component.ts`).
- Iframe-hosted pages: Tab off the last control can escape into browser chrome; the reporting-set
  editor redirects it to its cancel button (`@HostListener('document:keydown')`).

## I8. Keyboard operability of custom elements

- Prefer a native `<button>`/`<a>`. If you must keep a non-native element (a plain `div`/`span`
  you own, not a library host that already wraps a focusable control, see I17): `role="button"
  tabindex="0"`, handle **Enter and Space** (`$event.preventDefault()` on Space), and put the
  handlers on the focusable element itself.
- Positive `tabindex` (`1` and up), on any element: delete it (**FIX**; search `tabindex="[1-9]`).
  Focus then follows DOM order, so check DOM order matches visual order (last bullet).
- Clickable library icon with only `(click)` / `(keydown.enter)` on its host: mouse only. **FLAG**
  with two shipped outcomes: the icon's own activation input plus a name, where the installed
  version has one (renders a real button); or an icon-only library button
  (`<sol-button variant="tertiary" [icon] [ariaLabel]>`). Prefer the button when voice control
  must target it: an icon with an activation input was not found by Dragon. A `(keydown.enter)`
  next to `(click)` on a button is redundant (Enter already clicks) and may fire twice.
- Rows that are buttons and contain a nested control: ignore events from the nested control
  (`event.target.closest('.trash-icon')` in
  `app/cxone/admin/cxone-etl-reporting-set/components/cxone-reporting-set-flow-builder/cxone-reporting-set-flow-builder.component.ts`).
- `draggable="true"` swallows Enter: add an activation handler that calls `preventDefault()` and
  `stopPropagation()` (`onKeyboardActivate` in
  `app/wallboards/cxone-wallboards/reusables/cxone-widget-toolbar/`).
- Many items in one container -> one tab stop: `role="toolbar"` + roving tabindex
  (`[attr.tabindex]="i === activeIndex ? 0 : -1"`) with Arrow/Home/End. Radio group variant: the
  checked option gets 0 (the first when none is checked), the rest -1; Arrow keys wrap, Home/End
  jump, and focus moves with the selection (full recipe I15).
- Embedded widgets that are tab stops themselves (ag-Grid roots have `tabindex=0`): gate them with
  `[attr.inert]="reachable ? null : ''"` until the user enters the tile
  (`isWidgetTileContentReachable` in `app/wallboards/cxone-wallboards/reusables/cxone-custom-slide-canvas/cxone-custom-slide-canvas.component.html`).
- Keyboard resize/move for gridster tiles: `app/dashboard/responsive-dashboard/keyboard-utils.ts`
  (`getResizeDeltas`, `handleKeyboardEvent`) is the reference; `position: relative` on a gridster
  item breaks the layout.
- Tooltip/popover for keyboard users: `[solTooltip]` on the focusable element (SOL's tooltip
  opens on focus), `appendTo="body"` inside scroll containers; hand-built popovers need
  `triggers="mouseenter:mouseleave focus:blur"`. A tooltip-only icon is
  `role="img" [attr.aria-label] tabindex="0"`, not a `button` with `aria-haspopup`.
- Ag-Grid header tooltips: describe via `aria-describedby` to an sr-only span and call
  `tooltipDirective.show()/hide()` on `focusin/focusout`
  (`app/cxone/admin/cxone-etl-data-feed/create-edit-data-feed/cell-renderers/primary-key-header/`).
- DOM order = visual order: reverse the *data* (`.slice().reverse()`), not the layout with
  `flex-direction: *-reverse`.

## I9. Lists, listboxes, states

- Native `<ul>/<li>`; `role="list"`/`listitem` wrappers need layout CSS to keep a multi-column
  look. Do not put `role="group"` on a list (it replaces the native "N of M" announcement).
- A typed bullet prefix in each item ("- "): wrap it in `<span aria-hidden="true">` so the item
  text is the only content. A hand-added `role="list"` wrapper must not render when the list is
  empty (a list role needs list items): gate it, `*ngIf="items?.length > 0"`.
- A manual "N of M" in an `aria-label` duplicates what the list role already announces: prefer
  the native list and verify with JAWS.
- Single-select list as listbox (`app/reusables/metric-selector/metric-selector.component.html`):
  `role="listbox"` + `[attr.aria-activedescendant]`; items `role="option" tabindex="-1"
  [attr.aria-selected]="...? true : null"`; add an sr-only ", selected" suffix because NVDA does
  not reliably speak `aria-selected`; scroll containers `tabindex="-1"`; Tab leaves the list.
- Toggle/disclosure state: `sol-accordion-group`/`sol-accordion-item [header]` replaces a hand-built
  button + panel; `sol-button [ariaExpanded]`; `aria-pressed` for toggle nodes.
- Custom node with a composed name: build it in one method, make sure **every** branch yields a
  non-empty name (fallback text), and `aria-hidden` the visible duplicate.

## I10. Grids (ag-Grid through `sol-grid`)

Shared building blocks live in `app/reusables/services/ag-grid-helper.service.ts`:
`AgGridHelperService`, `setAgGridViewportsAccessibility`, `createActionColumnKeyDownHandler`,
`createContextMenuColumnDef`, `createContextMenuColumnDefWithCellStyle`,
`createTreeArrowKeyHandler`.

- **Actions column:**
  ```ts
  // in the column definitions (app/cxone/admin/cxone-etl-data-feed/cxone-etl-data-feed.component.ts)
  createContextMenuColumnDef(this.getLocalizationString("Actions", "Actions"), 120)
  // in the grid options (app/cxone/admin/cxone-objectives/cxone-objectives.component.ts)
  onCellKeyDown: createActionColumnKeyDownHandler('contextMenu'),
  ```
  The renderer implements `triggerAction()` (click the inner `button`; see
  `app/cxone/admin/cxone-etl-data-feed/actions-cell/data-feed-actions-cell-renderer.component.ts`).
  The header is a visible, localized name - a blank header (or an sr-only-only header) is
  announced as a bare position.
- **Tree grids:** `onCellKeyDown` chains `createTreeArrowKeyHandler('ag-Grid-AutoColumn')`
  (`app/cxone/admin/cxone-manage-metrics/cxone-manage-metrics.component.ts`).
- **Tab:** `suppressKeyboardEvent: p => p.event.key === 'Tab'` only on the cell that owns a real
  control. Leave `tabToNextCell` alone on grids with ordinary focusable cells. `sol-grid` forces
  `suppressCellFocus: false`, `ensureDomOrder: true`, `suppressColumnVirtualisation: true` and
  supplies its own Tab-into-cell handler; a colDef-level `suppressKeyboardEvent` replaces it.
  Tab stopping on every non-sortable header: the header Tab callback can return the next header
  whose colDef is not `sortable: false` (forward past the last goes to the first body cell,
  backward from the first leaves the grid), plus a `focusin` guard on `.ag-header` for headers
  reached another way. **FLAG**: check the fix does not switch sorting on as a side effect.
- **Sorting:** use `sol-grid`'s native header; to restyle the sort arrows set `icons:
  { sortAscending, sortDescending }` rather than registering a custom `agColumnHeader`. If a
  custom header is unavoidable, reuse `CxoneColumnHeaderRendererComponent`
  (`app/cxone/admin/cxone-manage-metrics/ag-grid-components/cxone-column-header-renderer/`).
- **Select-all header checkbox:** header cell gets an `aria-label` and a `MutationObserver`
  re-applies `aria-description`/`aria-label` when ag-Grid rewrites them (`restoreSelectAllAriaDescription`
  in `app/reusables/assign-tool/sol-cxone-assign-tool/sol-cxone-assign-tool.component.ts` and
  `app/cxone/admin/cxone-etl-reporting-set/components/add-simple-feed-modal/add-simple-feed-modal.component.ts`). Re-attach on row-data updates (the header node is
  replaced). Do not re-set `columnDefs` inside `sol-grid`'s `onGridReady`.
- **Group expand/collapse glyph read aloud:** hide the inner `.ag-icon`s from AT
  (`_hideGroupIconsFromAt` in `app/cxone/admin/cxone-objectives/cxone-objectives.component.ts`).
- **Context-menu names:** plain text only; HTML renders literally.
- **Row selection:** drop `rowSelection` where nothing reads the selection.
- **Custom full-width row:** if inner controls become focusable, guard the row-level key handler to
  fire only when the row wrapper itself is focused
  (`app/dashboard/modals/dashboard-access/dashboard-access.component.ts`, `onCellKeyDown`).
- **Kebab/More-options inside a cell:** Tab redirection between the cell and its inner button lives in
  `shared/ag-grid-components/simple-context-menu.ts`; skip hidden (`d-none`) buttons or the
  user is trapped.
- A modal opened from a grid context menu must not let ag-Grid steal focus back:
  `app/reusables/services/context-menu-focus-guard.service.ts`.

## I11. Charts

- Decorative (value shown as text nearby): `aria-hidden="true"` on a **wrapper** `<div>`, never
  on the `<canvas>` (Sonar S6825).
- ECharts: `EChartAccessibilityService.register(chart, config)` in
  `app/reusables/services/echart-accessibility.service.ts` (tab stop, roving index, live announcer).
- Chart.js: `ChartKeyboardNavigationService.createInstance(chart, component, type)` in
  `app/reusables/services/chart-keyboard-navigation.service.ts`.

## I12. CSS: contrast, focus ring, reflow, text spacing

- **Focus rings:** first check `project.focusStyles`. Some apps ship a global outline stripper
  that beats a plain `:focus-visible { outline }` rule. ClearView does (`Gamification.css`), and
  its fix is shared mixins: see the project file. Where the project has focus mixins, use them;
  otherwise write a `:focus-visible` rule with at least 3:1 contrast. A ring clipped by an
  `overflow:hidden` parent needs padding on that parent. On transformed tiles use an `::after`
  overlay (judgment). Inside an ag-Grid cell (cells clip overflow, so parent padding is not an
  option): make the control shorter than the row (`height: var(--sol-size-control-md)`) and draw
  the ring inside it with a negative `outline-offset`, scoped by a class.
- **Colour tokens** (never new hex values): use the design system's CSS custom properties (SOL
  `--sol-color-*`, Material `--mat-sys-*`/`--mdc-*`, PrimeNG design tokens) or the project's SCSS
  tokens. Known failing legacy values are in the project file. Targets: 4.5:1 text, 3:1 non-text
  (icons, borders of inputs, focus rings).
- A hand-rolled bordered button that fails contrast is replaced, not recoloured: use the library
  button with the right variant (`<sol-button variant="secondary" (buttonClick)="...">`,
  `button[mat-stroked-button]`, `p-button [outlined]`).
- **Reflow / zoom:** no fixed px widths in dialogs: `max-width: 100%; box-sizing: border-box`,
  `flex-wrap` on rows, `max-height: min(550px, 70vh); overflow-y: auto` on modal bodies. Keep
  footer buttons reachable at 200% zoom. Grids at 200%: give the main text column `flex: 1` and
  narrow fixed action columns instead of large fixed widths; a tooltip on a control inside a cell
  uses `appendTo="body"` so the grid does not clip it (**FLAG**, root cause inferred).
- **Text spacing:** rows that clip under user spacing overrides - `<p>` in a fixed-height box,
  `vertical-align` hacks - become `div` + flex centering.
- **Visually hidden text:** use the class named in `project.srOnlyClass` (`.sr-only`,
  `.visually-hidden`, `cdk-visually-hidden`) and verify it is defined where you use it. ClearView
  defines `.sr-only` per component (see the project file).

## I13. Localization of a11y strings

- Use the project's mechanism (`project.localization`) the way the file already does: a helper
  with an English default (ClearView: `this.getLocalizationString('Zoom_Level', 'Zoom level {0}%')`),
  a `translate` pipe, `$localize`, or i18next. Check whether it substitutes placeholders; if not,
  substitute them yourself.
- Where the keys live and their file format are recorded in `project.localization.stringFiles`
  (ClearView: 11 `.language` files, format in the project file). Mirror the neighbouring entries.
- Wording: no hyphens/symbols ("Read only"), no trailing punctuation tricks except a comma to
  force a pause in an sr-only description; keep the full visible phrase inside the name.
- Names with a variable part (row number, file name): concatenating in the template
  (`('button.delete' | translate) + ' ' + (i + 1)`) fixes the English word order. Where the
  mechanism substitutes placeholders, prefer one string with a placeholder (**FLAG**).

## I14. Prefer the library's built-in over hand-rolling

A hand-built control re-creates bugs the library has already fixed. Before writing a custom
search box, accordion, tooltip, counter, dialog header, menu, listbox or button, look for the
library's version (`lib-lookup.mjs --find <word>`). If it exists, replacing the hand-built one is
usually a **FLAG**, because it changes visuals. Built-in tables per library:
[SOL](libraries/sol-angular.md#3-built-ins-to-prefer-over-hand-rolling-i14),
[Material/CDK](libraries/angular-material-cdk.md#cdk-primitives-reuse-instead-of-re-implementing),
[PrimeNG](libraries/primeng.md), [ng-bootstrap / ngx-bootstrap](libraries/bootstrap-angular.md).

The same applies to hand-added ARIA on a library host: `role="checkbox" [attr.aria-checked]` on a
checkbox component re-creates what the component already renders. Remove it and use the typed
inputs (I1).

## I15. Custom single-select widgets as native radio groups

A star rating or other pick-one widget exposed as a slider: rebuild it as native radios.
**FIX** when the widget is new or changed in the diff and is plain markup you own; **FLAG** when
it sits in untouched code or wraps a library control (checklist B).
```html
<span id="rating-label">{{ratingLabel}}</span>
<div role="radiogroup" aria-labelledby="rating-label" (keydown)="onRatingKeydown($event)">
  <label *ngFor="let o of options"><input type="radio" class="star-input sr-only" formControlName="rating"
      [value]="o.value" [attr.tabindex]="getTabIndex(o.value)" /><span class="sr-only">{{o.label}}</span>
    <svg class="star-glyph" aria-hidden="true" focusable="false">...</svg></label>
</div>
```
- Group name: a `<span>` linked by `aria-labelledby` (a `<label for>` cannot name a `div` group).
  Per-option sr-only text with singular and plural strings; decorative glyph `aria-hidden`.
- Keyboard needed a follow-up fix: roving tabindex (checked 0, first when none, rest -1), Arrow
  wrap, Home/End, focus follows the selection, no-op when read only (I8). Hidden input means no
  visible ring: `.star-input:focus-visible ~ .star-glyph { outline: ... }`.

## I16. No naming attribute on a generic-role element

`aria-label` / `aria-labelledby` on a `div`, `span` or custom-element host with no role is not
allowed (ARC: "not allowed on generic"); a typed input that the component forwards to such a host
is the same bug (I1).
- Visible text already names it (a tab set under the page heading, an overlay message div): remove
  the attribute.
- Container that should be a named landmark or group: add the role, `role="region"` or
  `role="group"`, next to the existing `aria-labelledby`.
- Name carries content on a plain `span` (a count badge): make it real text. Keep what sighted
  users see unchanged: show the original value and put the extra words in sr-only text.
- Wrapper around a single control: put the name on the control (`<label for>` or its own
  `aria-label`), then drop it from the wrapper.
- **FIX** in the three cases above and when the element is evidently already named or decorative;
  otherwise **FLAG**.
  Detector: `aria-label`/`aria-labelledby` on an element with no `role` in the diff.

## I17. No tabindex on a library host that wraps a focusable control

`tabindex="0"` on the host of a library control that renders its own focusable input or button
(seen with dropdown, date picker and time picker hosts) adds a stop on the host before the real
control. **FIX:** remove it. A positive `tabindex` on such a host is removed too, not changed
to `0`. The I8 `role="button" tabindex="0"` advice is for plain elements you own.
Detector: `<sol-[a-z-]+[^>]*\btabindex=`; confirm in the library file that the component wraps a
focusable control, otherwise ASK.

## Legacy `@niceltd/sol` 16.x (seen in practice, not verified against typings)

Seen in apps on legacy `@niceltd/sol` 16.x, not `@niceltd/sol-angular`. Do not assume the same
input names exist in sol-angular; check the library file. Each item is a **FLAG**.
- `sol-numeric-selector` with `[label]` and a same-text `[ariaLabel]` was read twice by JAWS;
  removing `[ariaLabel]` fixed it (I1).
- `sol-tabs [ariaLabel]` was reported landing on the generic `mat-tab-group` host and was removed (I16).
- Clickable `sol-icon`: `[iconClick]` plus `[ariaLabel]` renders a real button; plain `(click)` is
  mouse only. A separate fix swapped `sol-icon [iconClick]` for `sol-button` so Dragon could find it (I8).
- `sol-modal` Escape (with Angular Material 16): Esc closed nothing until `[allowEscape]="true"` was
  on the modal template (passing it only in the open config did not work) and the open config had
  `panelClass: 'mat-mdc-dialog-panel'`, a marker class sol-modal's Escape handler checks and
  Material 16 did not add. Keep the explanatory comment; may be obsolete after Material 17 (I6).
- `sol-numeric-selector` Home/End did not jump to min/max; the app added `(keydown.home)` /
  `(keydown.end)` on the host with `preventDefault()`. Read the limits from the same source as
  `[min]`/`[max]`, not hard-coded copies (I8, I14).
- Host `tabindex="0"` removed from `sol-dropdown`, `sol-date-picker`, `sol-time-picker` (I17).
