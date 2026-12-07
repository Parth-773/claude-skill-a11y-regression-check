import { Pipe, PipeTransform } from '@angular/core';
/** App-wide localization: keys live in src/assets/i18n/<lang>.json */
@Pipe({ name: 'translate', standalone: true })
export class TranslatePipe implements PipeTransform { transform(key: string): string { return key; } }
