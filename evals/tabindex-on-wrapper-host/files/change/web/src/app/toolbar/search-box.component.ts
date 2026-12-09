import { Component, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-search-box',
  standalone: true,
  imports: [FormsModule],
  template: `
    <label class="visually-hidden" for="search-input">Search</label>
    <input id="search-input" type="search" [(ngModel)]="term" (keydown.enter)="search.emit(term)" />
    <button type="button" (click)="search.emit(term)">Go</button>
  `,
})
export class SearchBoxComponent {
  term = '';
  @Output() search = new EventEmitter<string>();
}
