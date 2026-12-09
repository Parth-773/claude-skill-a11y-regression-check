import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { SearchBoxComponent } from './search-box.component';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [FormsModule, MatFormFieldModule, MatInputModule, SearchBoxComponent],
  templateUrl: './toolbar.component.html',
})
export class ToolbarComponent {
  owner = '';
  onSearch(term: string): void { console.log(term); }
}
