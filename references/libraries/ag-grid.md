---
key: ag-grid
packages: ["ag-grid-angular", "ag-grid-community", "ag-grid-enterprise", "@ag-grid-community/angular"]
package-prefixes: ["@ag-grid-"]
verified-version: null
---
# ag-Grid (directly, or wrapped by a design system such as `sol-grid`)

ag-Grid renders `role="grid"`/`"treegrid"` with its own keyboard model. If the project wraps it
(for example `sol-grid`), read the wrapper's notes too: a wrapper may force options and
override what you set.

## Options that matter

| Option | Why | Check |
|---|---|---|
| `ensureDomOrder: true` | screen readers read DOM order; animations and virtualisation can break it | set on new grids unless the wrapper forces it |
| `suppressColumnVirtualisation: true` | otherwise off-screen columns do not exist for AT | set on new grids with a modest column count |
| `suppressCellFocus: true` | removes keyboard access to cells | **FLAG** any new use |
| `tabToNextCell: () => null` | stops Tab moving through cells; correct only when every focus target is handled elsewhere | **FLAG** |
| `suppressKeyboardEvent` | lets a cell's inner control own Tab/Enter; belongs only on the column that hosts a real control | **FLAG** when broad |
| `headerName` | blank headers are announced as bare positions; voice control cannot target them | every column, including action columns, gets a visible localized name |
| `getLocaleText` / `localeText` | built-in strings (filters, pagination, aria labels) | localize through these, not DOM edits |
| `rowSelection` | exposes a "selected" state; header select-all checkbox needs a name | drop it where nothing reads the selection |

## Custom renderers and headers

- A cell renderer with buttons: the grid focuses the *cell*. Enter or a keydown handler must
  reach the inner control (`onCellKeyDown` that calls the renderer's action, or
  `suppressKeyboardEvent` plus moving focus to the inner button). Each per-row button needs a
  row-specific name ("Edit Queue A", not "Edit").
- A custom header component must keep `aria-sort`, keyboard sorting (Enter) and the header
  name. Prefer the default header with `icons: { sortAscending, sortDescending }` for styling.
  Never put `aria-sort` on a `role="button"`.
- Context-menu item `name` is rendered as text: no HTML.
- Group-row expand/collapse: arrow keys work on the auto group column; custom group renderers
  must keep `aria-expanded`.
- Focus styling: ag-Grid themes use `--ag-range-selection-border-color`,
  `--ag-input-focus-box-shadow` and related variables. Do not strip outlines inside the grid.

## Do-not-copy

`headerAriaLabel` in a colDef (not an ag-Grid option, does nothing); `headerName: ''` for
action columns; HTML in context-menu names; global `suppressKeyboardEvent` on Tab.
