import { Component } from '@angular/core';
import { NgFor } from '@angular/common';

@Component({
  selector: 'app-session-summary',
  standalone: true,
  imports: [NgFor],
  templateUrl: './session-summary.component.html',
})
export class SessionSummaryComponent {
  metrics = [{ name: 'Average handle time' }, { name: 'First contact resolution' }, { name: 'Quality score' }];
  attendees = ['Alex Rivera', 'Sam Okafor'];
}
