import { Component } from '@angular/core';

@Component({ selector: 'cv-reports', template: '<h1>{{ getLocalizationString("Reports", "Reports") }}</h1>' })
export class ReportsComponent {
  getLocalizationString(key: string, def: string): string { return def; }
}
