import { Component } from '@angular/core';

@Component({ selector: 'cv-tag-filter', templateUrl: './tag-filter.component.html' })
export class TagFilterComponent {
  tags = [{ name: 'Sales' }, { name: 'Support' }];
  getLocalizationString(key: string, def: string): string { return def; }
  onRemove(t: { name: string }): void { this.tags = this.tags.filter(x => x !== t); }
  reload(): void { /* reload tags */ }
}
