import { Injectable, computed, signal } from '@angular/core';
import { CartItem, MenuItem } from '../models/restaurant.model';

const DELIVERY_FEE = 3.99;

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly _items = signal<CartItem[]>([]);
  readonly items = this._items.asReadonly();

  readonly itemCount = computed(() =>
    this._items().reduce((sum, i) => sum + i.quantity, 0),
  );

  readonly subtotal = computed(() =>
    this._items().reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0),
  );

  readonly deliveryFee = computed(() => (this._items().length > 0 ? DELIVERY_FEE : 0));

  readonly total = computed(() => this.subtotal() + this.deliveryFee());

  readonly restaurantId = computed(() => this._items()[0]?.restaurantId ?? null);

  addItem(restaurantId: number, restaurantName: string, menuItem: MenuItem): void {
    const current = this._items();

    // A cart can only contain items from one restaurant at a time.
    if (current.length > 0 && current[0].restaurantId !== restaurantId) {
      const confirmed = confirm(
        `Your cart has items from ${current[0].restaurantName}. Start a new cart with ${restaurantName} instead?`,
      );
      if (!confirmed) {
        return;
      }
      this._items.set([]);
    }

    const existing = this._items().find((i) => i.menuItem.id === menuItem.id);
    if (existing) {
      this.updateQuantity(menuItem.id, existing.quantity + 1);
      return;
    }

    this._items.update((items) => [
      ...items,
      { restaurantId, restaurantName, menuItem, quantity: 1 },
    ]);
  }

  updateQuantity(menuItemId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(menuItemId);
      return;
    }
    this._items.update((items) =>
      items.map((i) => (i.menuItem.id === menuItemId ? { ...i, quantity } : i)),
    );
  }

  removeItem(menuItemId: number): void {
    this._items.update((items) => items.filter((i) => i.menuItem.id !== menuItemId));
  }

  clear(): void {
    this._items.set([]);
  }
}
