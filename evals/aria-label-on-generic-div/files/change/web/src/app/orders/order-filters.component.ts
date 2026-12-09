import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-order-filters',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './order-filters.component.html',
})
export class OrderFiltersComponent {
  query = '';
  status = 'all';
  count = 12;
}
