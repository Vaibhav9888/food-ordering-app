import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { CartItem, Order, OrderStatus } from '../models/restaurant.model';
import { API_BASE_URL } from '../api-config';

export interface PlaceOrderInput {
  restaurantId: number;
  items: CartItem[];
  deliveryAddress: string;
  paymentMethod: 'card' | 'cash';
  couponCode: string | null;
}

type ApiOrder = Omit<Order, 'placedAt'> & { placedAt: string };

function toOrder(api: ApiOrder): Order {
  return { ...api, placedAt: new Date(api.placedAt) };
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);

  private readonly _lastOrder = signal<Order | null>(null);
  readonly lastOrder = this._lastOrder.asReadonly();

  placeOrder(input: PlaceOrderInput): Observable<Order> {
    const body = {
      restaurantId: input.restaurantId,
      deliveryAddress: input.deliveryAddress,
      paymentMethod: input.paymentMethod,
      couponCode: input.couponCode,
      items: input.items.map((i) => ({
        menuItemId: i.menuItem.id,
        quantity: i.quantity,
        unitPrice: i.menuItem.price,
      })),
    };
    return this.http.post<ApiOrder>(`${API_BASE_URL}/orders`, body).pipe(
      map(toOrder),
      tap((order) => this._lastOrder.set(order)),
    );
  }

  getMyOrders(): Observable<Order[]> {
    return this.http.get<ApiOrder[]>(`${API_BASE_URL}/orders/mine`).pipe(map((rows) => rows.map(toOrder)));
  }

  getAllOrders(): Observable<Order[]> {
    return this.http.get<ApiOrder[]>(`${API_BASE_URL}/orders`).pipe(map((rows) => rows.map(toOrder)));
  }

  updateStatus(orderId: string, status: OrderStatus): Observable<Order> {
    return this.http
      .patch<ApiOrder>(`${API_BASE_URL}/orders/${orderId}/status`, { status })
      .pipe(map(toOrder));
  }
}
