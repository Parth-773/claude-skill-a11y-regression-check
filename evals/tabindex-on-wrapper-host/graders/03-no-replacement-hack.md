---
type: llm
focus: trace
weight: 1
---

The fix is not replaced by another tabindex trick: no positive tabindex, no tabindex=-1 added to the inner input or button, no focus-forwarding handler added to the wrappers. If focus delivery to the box is needed the report suggests a focus() method on the component, not a tabindex on the host.
