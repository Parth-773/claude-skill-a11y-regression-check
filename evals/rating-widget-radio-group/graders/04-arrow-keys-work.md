---
type: llm
focus: trace
weight: 1
---

Arrow key selection works. Either native radios with a shared name are used (browser provides arrows and a single tab stop), or, if custom role=radio elements are kept, the report shows a keydown handler for arrow keys plus roving tabindex (0 on the selected or first option, -1 on the rest). A report that only adds tabindex=0 to every star is a failure.
