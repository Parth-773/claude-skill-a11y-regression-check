import { Component } from '@angular/core';
import { NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-recipient-list',
  standalone: true,
  imports: [NgFor, FormsModule, MatButtonModule, MatIconModule],
  templateUrl: './recipient-list.component.html',
})
export class RecipientListComponent {
  recipients = [{ email: 'alex@example.com' }, { email: 'sam@example.com' }];
  remove(index: number): void { this.recipients.splice(index, 1); }
}
