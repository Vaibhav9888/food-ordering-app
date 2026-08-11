import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { CouponService } from '../../services/coupon.service';

const DELIVERY_FEE = 3.99;

@Component({
  selector: 'app-checkout',
  imports: [FormsModule, DecimalPipe, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css',
})
export class CheckoutComponent {
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly couponService = inject(CouponService);
  readonly cartService = inject(CartService);

  readonly address = signal('');
  readonly paymentMethod = signal<'card' | 'cash'>('card');
  readonly submitted = signal(false);
  readonly placingOrder = signal(false);

  readonly couponInput = signal('');
  readonly appliedCoupon = signal<{ code: string; discountAmount: number } | null>(null);
  readonly couponMessage = signal('');
  readonly couponMessageIsError = signal(false);
  readonly checkingCoupon = signal(false);

  readonly discount = computed(() => this.appliedCoupon()?.discountAmount ?? 0);
  readonly total = computed(() =>
    Math.max(0, this.cartService.subtotal() + DELIVERY_FEE - this.discount()),
  );

  applyCoupon(): void {
    this.checkingCoupon.set(true);
    this.couponService.validateForOrder(this.couponInput(), this.cartService.subtotal()).subscribe((result) => {
      this.checkingCoupon.set(false);
      this.couponMessage.set(result.message);
      this.couponMessageIsError.set(!result.valid);
      if (result.valid) {
        this.appliedCoupon.set({
          code: this.couponInput().trim().toUpperCase(),
          discountAmount: result.discountAmount,
        });
      } else {
        this.appliedCoupon.set(null);
      }
    });
  }

  removeCoupon(): void {
    this.appliedCoupon.set(null);
    this.couponInput.set('');
    this.couponMessage.set('');
  }

  placeOrder(): void {
    this.submitted.set(true);
    const restaurantId = this.cartService.restaurantId();
    if (!this.address().trim() || this.cartService.items().length === 0 || restaurantId === null) {
      return;
    }

    this.placingOrder.set(true);
    this.orderService
      .placeOrder({
        restaurantId,
        items: this.cartService.items(),
        deliveryAddress: this.address().trim(),
        paymentMethod: this.paymentMethod(),
        couponCode: this.appliedCoupon()?.code ?? null,
      })
      .subscribe({
        next: () => {
          this.cartService.clear();
          this.router.navigate(['/order-confirmation']);
        },
        error: () => {
          this.placingOrder.set(false);
          this.couponMessage.set('Something went wrong placing your order. Please try again.');
          this.couponMessageIsError.set(true);
        },
      });
  }
}
