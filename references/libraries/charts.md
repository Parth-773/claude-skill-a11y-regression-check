---
key: charts
packages: ["echarts", "ngx-echarts", "chart.js", "ng2-charts", "highcharts", "highcharts-angular", "ag-charts-community", "ag-charts-enterprise", "ag-charts-angular", "@swimlane/ngx-charts"]
verified-version: null
---
# Charts

Charts render to `<canvas>` or SVG and are invisible to assistive technology by default. First
decide which kind of chart it is:

- **Decorative**: the same values are visible as text nearby. Put `aria-hidden="true"` on a
  **wrapper** `<div>`. Do not put it on the `<canvas>` itself, because Sonar S6825 flags
  `aria-hidden` on focusable or semantic elements.
- **Informative**: it must provide a text alternative (a summary plus access to the data) and,
  if interactive, keyboard access. If the project has a shared chart-a11y service, use it (the
  project profile's `sharedA11yHelpers` lists it). If it has none, **FLAG** the new chart.

| Library | Built-in support | Minimum |
|---|---|---|
| ECharts (`echarts`, `ngx-echarts`) | `aria: { enabled: true }` option generates a description; `aria.decal.show: true` adds patterns so series are not told apart by colour alone | enable `aria`; add a visible or sr-only summary; keyboard data access needs custom work or a shared service |
| Chart.js (`chart.js`, `ng2-charts`) | none | `role="img"` and an `aria-label` summary on the `<canvas>`, or fallback content inside it; offer a data table for detail |
| Highcharts | accessibility module (`highcharts/modules/accessibility`) adds keyboard navigation and descriptions | load the module once at bootstrap; set `accessibility.description` |
| AG Charts | built-in keyboard and ARIA in recent versions (verify) | set a title/description |
| ngx-charts | partial | wrapper summary + table |

In every library, keep tooltips reachable or duplicate their content elsewhere, use
contrast-safe series colours (3:1 against the background and adjacent series), and never rely
on colour alone in the legend.
