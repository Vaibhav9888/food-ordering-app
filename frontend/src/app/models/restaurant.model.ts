export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  isVeg: boolean;
  imageUrl: string;
}

export interface Restaurant {
  id: number;
  name: string;
  cuisine: string[];
  rating: number;
  priceRange: 1 | 2 | 3;
  deliveryTimeMinutes: number;
  address: string;
  imageUrl: string;
  description: string;
  menu: MenuItem[];
}

export interface CartItem {
  restaurantId: number;
  restaurantName: string;
  menuItem: MenuItem;
  quantity: number;
}

export type OrderStatus = 'placed' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export interface OrderLineItem {
  menuItemId: number;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: number | null;
  customerEmail: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode: string | null;
  total: number;
  placedAt: Date;
  deliveryAddress: string;
  status: OrderStatus;
}
