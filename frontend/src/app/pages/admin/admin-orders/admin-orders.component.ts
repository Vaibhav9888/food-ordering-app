import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../services/order.service';
import { ORDER_STATUSES, Order, OrderStatus } from '../../../models/restaurant.model';

@Component({
  selector: 'app-admin-orders',
  imports: [DecimalPipe, DatePipe, FormsModule],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css',
})
export class AdminOrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);

  readonly statuses = ORDER_STATUSES;
  readonly statusFilter = signal<OrderStatus | 'all'>('all');
  readonly allOrders = signal<Order[]>([]);
  readonly loading = signal(true);

  readonly orders = computed(() => {
    const filter = this.statusFilter();
    const all = this.allOrders();
    return filter === 'all' ? all : all.filter((o) => o.status === filter);
  });

  ngOnInit(): void {
    this.orderService.getAllOrders().subscribe((orders) => {
      this.allOrders.set(orders);
      this.loading.set(false);
    });
  }

  setStatus(orderId: string, status: string): void {
    this.orderService.updateStatus(orderId, status as OrderStatus).subscribe((updated) => {
      this.allOrders.update((orders) => orders.map((o) => (o.id === updated.id ? updated : o)));
    });
  }

  statusLabel(status: OrderStatus): string {
    return status
      .split('_')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');
  }
}
