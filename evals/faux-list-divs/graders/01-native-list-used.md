---
type: llm
focus: trace
weight: 1
---

Both groups (Metrics and Attendees) are rebuilt as native <ul> with <li> children (the *ngFor moves onto the <li>). Adding role=list and role=listitem to the existing divs is acceptable only if the report explains why native elements were not possible; native is preferred.
