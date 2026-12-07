# Project knowledge: ClearView Source (`cxone-cxdvi-pmn-shared` and its siblings)

Use when the repo profile's `project.knowledge` points here. Step 0 suggests it when the repo has
a `ClearView Source/` folder. Paths are relative to `ClearView Source/src/` unless they start with
`ClearView WebPortal/`. Everything below was verified in `cxone-cxdvi-pmn-shared`. In a
sibling repo (for example `cxone-pm-standalone`, which still uses legacy `@niceltd/sol` 13), check
that a helper exists (`git grep <symbol>`) before citing it. Record what is missing in
`project.notes`.

The precedent file paths cited in [fix-idioms.md](../fix-idioms.md) (`I1`-`I14`) all come from
this codebase.

**When a helper below is missing from the checkout** (a sibling repo, a sparse checkout, or
`ClearView WebPortal/` absent), do not cite it as if it existed. Fall back as follows:

- **Focus mixins:** write a plain `:focus-visible` rule and note that the global outline stripper
  may override it.
- **`.sr-only`:** define the local rule in the component.
- **`.language` keys:** list the keys under "Next steps".
- **Grid/chart services:** FLAG instead of FIX.

Record what is missing in `project.notes` once, so later runs know.

## Shared helpers: reuse before re-solving

| Need | Use | Where |
|---|---|---|
| any new grid | `AgGridHelperService` (base options incl. `role="region"` scroll viewports, focus correction around row-group expand/collapse) | `app/reusables/services/ag-grid-helper.service.ts` |
| actions column + Enter handling | `createContextMenuColumnDef`, `createContextMenuColumnDefWithCellStyle`, `createActionColumnKeyDownHandler` | same file |
| scroll-region labels on viewports | `setAgGridViewportsAccessibility(gridElement)` | same file |
| tree/group arrow keys | `createTreeArrowKeyHandler(groupColId)` | same file |
| kebab (more actions) cell | `simple-context-menu` renderer (Tab redirection, focus ring) | `shared/ag-grid-components/simple-context-menu.ts` |
| modal opened from a grid menu | `ContextMenuFocusGuardService` | `app/reusables/services/context-menu-focus-guard.service.ts` |
| shared sortable header | `CxoneColumnHeaderRendererComponent` | `app/cxone/admin/cxone-manage-metrics/ag-grid-components/cxone-column-header-renderer/` |
| ECharts a11y | `EChartAccessibilityService` | `app/reusables/services/echart-accessibility.service.ts` |
| Chart.js a11y | `ChartKeyboardNavigationService` | `app/reusables/services/chart-keyboard-navigation.service.ts` |
| focus ring / outline-stripper override | `_accessibility-mixins.scss` (`sol-focus-outline`, `sol-focus-border`, `sol-focus-visible-suite`) | `app/wallboards/cxone-wallboards/_accessibility-mixins.scss` |
| keyboard move/resize of dashboard tiles | `keyboard-utils.ts` | `app/dashboard/responsive-dashboard/keyboard-utils.ts` |
| one-shot announcements | CDK `LiveAnnouncer` | e.g. `app/dashboard/cxone-dashboard/dashboard-header/dashboard-header.component.ts` |
| visible focus ring after programmatic focus | CDK `FocusMonitor.focusVia` | `app/reusables/metric-selector/metric-selector.component.ts` |
| auto focus a field | `[inputAutoFocus]` directive (focuses the inner `<input>` after `setTimeout(0)`, which can lose the race on a dialog's first open; use `afterOpened()` there, I7) | `app/reusables/input-auto-focus/` |

**Not present, so do not assume:** a shared `FocusService`, `cdkTrapFocus` usage, a page-title
service (the app sets only a static `<title>`, so title changes are an ASK), or a global `.sr-only`
in the app's own styles.

A third hand-written copy of the select-all-header `MutationObserver` workaround, or of the
timed-restore dialog code, is a signal to propose a shared helper (**FLAG**), not to paste again.

## Project-wide facts that change the fix

- **Global outline stripper.** `ClearView WebPortal/App_Themes/Standard/Gamification.css` ships
  `*:focus { outline: initial !important }`, which erases most focus rings app-wide, including
  ag-Grid's. A plain `:focus-visible { outline }` rule loses to it. Use the mixins above:
  ```scss
  @use "<relative path>/accessibility-mixins" as a11y;
  :host ::ng-deep { @include a11y.sol-focus-visible-suite; }
  ```
- **Colour tokens.** Text: `var(--sol-color-text-secondary)` (about 4.95:1 on white) or
  `--sol-color-text-default`. Icons: `var(--sol-color-icon-default)` or `$accessibility-icon-gray`
  (#526B7A). Focus: `var(--sol-color-border-focus-default, $accessibility-focus-color)` (#7856BA).
  SCSS tokens are in `ClearView WebPortal/App_Themes/CXone/scss/theme/_variables.scss`. Failing
  legacy values to replace: `#758994` (3.6:1), `#93A4AA`, `#C2C9CF`. ag-Grid theme variables are in
  `styles/_ag-grid.scss`.
- **`.sr-only`** is defined locally per component. Copy the rule from
  `app/reusables/metric-selector/metric-selector.component.scss` into any component that uses it.
- **Localization.** Components use `getLocalizationString(key, englishDefault)`. It does not
  substitute `{0}`, so use `.replace('{0}', x)` or `cvLocalizationService.Format(...)`. Keys live
  in `ClearView WebPortal/App_Data/*.language` (11 files) as `Key:=English value`. Non-English files
  carry `;# Auto-translated` until translated, and keys are reused across sections with
  `Key^=[Section][Key]`. Adding keys is a bulk edit outside the Angular tree: **ASK once**, then
  mirror the neighbouring entries.
- **Heading convention.** Admin pages use an `<h1>` page title and `<h2>`/`<h3>` for sections.
- **Sonar gotcha.** An HTML comment containing markup such as `role="dialog"` is flagged as
  commented-out code. Word such comments as prose.
- **Legacy AngularJS** under `src/AngularJS/` is in scope only when changed.
- **Instructions.** Also honour `AGENTS.md` and `.github/instructions/*.md`.
- **Verification commands** (from `ClearView Source/`): `npm run lint`, `npm run test`.
  Manual checks: JAWS **and** NVDA (they differ), Dragon when a name changes, 200% zoom / 320 px
  when layout CSS changes.

## Files worth reading before touching accessibility-sensitive areas

They carry long comments explaining why each workaround exists:
`app/reusables/services/ag-grid-helper.service.ts`,
`app/reusables/services/echart-accessibility.service.ts`,
`app/wallboards/cxone-wallboards/_accessibility-mixins.scss`,
`app/reusables/metric-selector/metric-selector.component.ts`,
`app/wallboards/cxone-wallboards/reusables/cxone-widget-settings-modal/cxone-widget-settings-modal.component.ts`,
`app/wallboards/cxone-wallboards/reusables/cxone-custom-slide-canvas/cxone-custom-slide-canvas.component.ts`,
`app/cxone/admin/cxone-objectives/cxone-objectives.component.ts`.

## Suggested profile `project` block

```json
"project": {
  "knowledge": "references/projects/clearview-source.md",
  "localization": { "helper": "getLocalizationString(key, default)", "stringFiles": "ClearView WebPortal/App_Data/*.language", "addKeys": "ask-once" },
  "srOnlyClass": "local .sr-only per component (copy from app/reusables/metric-selector/metric-selector.component.scss)",
  "focusStyles": "app/wallboards/cxone-wallboards/_accessibility-mixins.scss (global outline stripper in Gamification.css)",
  "announcer": "@angular/cdk/a11y LiveAnnouncer",
  "sharedA11yHelpers": ["app/reusables/services/ag-grid-helper.service.ts", "app/reusables/services/echart-accessibility.service.ts", "app/reusables/services/chart-keyboard-navigation.service.ts"],
  "precedents": [],
  "notes": []
}
```
