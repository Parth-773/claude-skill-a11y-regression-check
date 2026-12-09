import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';

@Component({
  selector: 'app-session-header',
  standalone: true,
  imports: [MatButtonModule, MatMenuModule],
  templateUrl: './session-header.component.html',
})
export class SessionHeaderComponent {
  close(): void {}
  edit(): void {}
  send(): void {}
  duplicate(): void {}
}
