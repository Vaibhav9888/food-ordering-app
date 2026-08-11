import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RestaurantService } from '../../services/restaurant.service';
import { Restaurant } from '../../models/restaurant.model';
import { StarRatingComponent } from '../../shared/star-rating/star-rating.component';

@Component({
  selector: 'app-restaurant-list',
  imports: [FormsModule, RouterLink, StarRatingComponent],
  templateUrl: './restaurant-list.component.html',
  styleUrl: './restaurant-list.component.css',
})
export class RestaurantListComponent implements OnInit {
  private readonly restaurantService = inject(RestaurantService);

  readonly allRestaurants = signal<Restaurant[]>([]);
  readonly loading = signal(true);

  readonly cuisines = computed(() => {
    const set = new Set<string>();
    this.allRestaurants().forEach((r) => r.cuisine.forEach((c) => set.add(c)));
    return Array.from(set).sort();
  });

  readonly searchTerm = signal('');
  readonly selectedCuisine = signal('');
  readonly maxPrice = signal<0 | 1 | 2 | 3>(0);
  readonly minRating = signal(0);

  readonly filteredRestaurants = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const cuisine = this.selectedCuisine();
    const maxPrice = this.maxPrice();
    const minRating = this.minRating();

    return this.allRestaurants().filter((r) => {
      const matchesTerm =
        !term ||
        r.name.toLowerCase().includes(term) ||
        r.cuisine.some((c) => c.toLowerCase().includes(term)) ||
        r.menu.some((m) => m.name.toLowerCase().includes(term));
      const matchesCuisine = !cuisine || r.cuisine.includes(cuisine);
      const matchesPrice = !maxPrice || r.priceRange <= maxPrice;
      const matchesRating = !minRating || r.rating >= minRating;
      return matchesTerm && matchesCuisine && matchesPrice && matchesRating;
    });
  });

  ngOnInit(): void {
    this.restaurantService.getRestaurants().subscribe((restaurants) => {
      this.allRestaurants.set(restaurants);
      this.loading.set(false);
    });
  }

  priceLabel(range: number): string {
    return '$'.repeat(range);
  }

  setMaxPrice(value: string): void {
    this.maxPrice.set(Number(value) as 0 | 1 | 2 | 3);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedCuisine.set('');
    this.maxPrice.set(0);
    this.minRating.set(0);
  }
}
