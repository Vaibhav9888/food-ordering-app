import { Routes } from '@angular/router';
import { RestaurantListComponent } from './pages/restaurant-list/restaurant-list.component';
import { RestaurantDetailComponent } from './pages/restaurant-detail/restaurant-detail.component';
import { CartComponent } from './pages/cart/cart.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { OrderConfirmationComponent } from './pages/order-confirmation/order-confirmation.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { MyOrdersComponent } from './pages/my-orders/my-orders.component';
import { AdminShellComponent } from './pages/admin/admin-shell/admin-shell.component';
import { AdminOrdersComponent } from './pages/admin/admin-orders/admin-orders.component';
import { AdminCouponsComponent } from './pages/admin/admin-coupons/admin-coupons.component';
import { adminGuard, customerAuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: RestaurantListComponent },
  { path: 'restaurant/:id', component: RestaurantDetailComponent },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent, canActivate: [customerAuthGuard] },
  { path: 'order-confirmation', component: OrderConfirmationComponent, canActivate: [customerAuthGuard] },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'my-orders', component: MyOrdersComponent, canActivate: [customerAuthGuard] },
  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'orders', pathMatch: 'full' },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'coupons', component: AdminCouponsComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
