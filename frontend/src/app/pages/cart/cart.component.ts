import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css',
})
export class CartComponent {
  private readonly router = inject(Router);
  readonly cartService = inject(CartService);

  increment(menuItemId: number, currentQty: number): void {
    this.cartService.updateQuantity(menuItemId, currentQty + 1);
  }

  decrement(menuItemId: number, currentQty: number): void {
    this.cartService.updateQuantity(menuItemId, currentQty - 1);
  }

  remove(menuItemId: number): void {
    this.cartService.removeItem(menuItemId);
  }

  goToCheckout(): void {
    this.router.navigate(['/checkout']);
  }
}
