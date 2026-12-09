import { Component, EventEmitter, Output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';

@Component({
  selector: 'app-feedback-rating',
  standalone: true,
  imports: [NgFor, NgIf],
  templateUrl: './feedback-rating.component.html',
  styleUrl: './feedback-rating.component.scss',
})
export class FeedbackRatingComponent {
  stars = [1, 2, 3, 4, 5];
  value = 0;
  @Output() valueChange = new EventEmitter<number>();

  select(star: number): void {
    this.value = star;
    this.valueChange.emit(star);
  }
}
