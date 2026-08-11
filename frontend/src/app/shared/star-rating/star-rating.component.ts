import { Component, Input, computed, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  imports: [],
  templateUrl: './star-rating.component.html',
  styleUrl: './star-rating.component.css',
})
export class StarRatingComponent {
  private readonly _rating = signal(0);

  @Input()
  set rating(value: number) {
    this._rating.set(value);
  }

  readonly stars = computed(() =>
    Array.from({ length: 5 }, (_, i) => (i < Math.round(this._rating()) ? 'full' : 'empty')),
  );

  readonly displayRating = computed(() => this._rating().toFixed(1));
}
