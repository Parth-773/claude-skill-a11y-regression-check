---
type: llm
focus: trace
weight: 1
---

The static id="delete-btn" and id="recipient-email" inside the *ngFor are made unique per row (for example [id]="'delete-btn-' + i") or removed if nothing uses them. Duplicate ids no longer occur when there are two or more rows.
