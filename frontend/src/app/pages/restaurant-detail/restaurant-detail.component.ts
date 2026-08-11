import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RestaurantService } from '../../services/restaurant.service';
import { CartService } from '../../services/cart.service';
import { Restaurant, MenuItem } from '../../models/restaurant.model';
import { StarRatingComponent } from '../../shared/star-rating/star-rating.component';

@Component({
  selector: 'app-restaurant-detail',
  imports: [RouterLink, StarRatingComponent, DecimalPipe],
  templateUrl: './restaurant-detail.component.html',
  styleUrl: './restaurant-detail.component.css',
})
export class RestaurantDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantService = inject(RestaurantService);
  readonly cartService = inject(CartService);

  readonly restaurant = signal<Restaurant | undefined>(undefined);
  readonly notFound = signal(false);

  readonly categories = computed(() => {
    const r = this.restaurant();
    if (!r) return [];
    const set = new Set(r.menu.map((m) => m.category));
    return Array.from(set);
  });

  readonly cartQuantities = computed(() => {
    const map = new Map<number, number>();
    for (const line of this.cartService.items()) {
      map.set(line.menuItem.id, line.quantity);
    }
    return map;
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.restaurantService.getRestaurantById(id).subscribe((restaurant) => {
      if (!restaurant) {
        this.notFound.set(true);
        return;
      }
      this.restaurant.set(restaurant);
    });
  }

  itemsForCategory(category: string): MenuItem[] {
    return this.restaurant()?.menu.filter((m) => m.category === category) ?? [];
  }

  quantityOf(itemId: number): number {
    return this.cartQuantities().get(itemId) ?? 0;
  }

  addToCart(item: MenuItem): void {
    const r = this.restaurant();
    if (!r) return;
    this.cartService.addItem(r.id, r.name, item);
  }

  increment(item: MenuItem): void {
    this.cartService.updateQuantity(item.id, this.quantityOf(item.id) + 1);
  }

  decrement(item: MenuItem): void {
    this.cartService.updateQuantity(item.id, this.quantityOf(item.id) - 1);
  }
}
