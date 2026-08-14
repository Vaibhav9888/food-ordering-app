import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OrderService, PlaceOrderInput } from './order.service';
import { API_BASE_URL } from '../api-config';
import { CartItem, MenuItem, OrderStatus } from '../models/restaurant.model';

const menuItem: MenuItem = {
  id: 5,
  name: 'Burger',
  description: '',
  price: 10,
  category: 'Mains',
  isVeg: false,
  imageUrl: '',
};

const cartItem: CartItem = {
  restaurantId: 1,
  restaurantName: 'Pizza Place',
  menuItem,
  quantity: 2,
};

const apiOrder = {
  id: 'ORD-42',
  dbId: 42,
  userId: 1,
  customerEmail: 'a@b.com',
  restaurantId: 1,
  status: 'placed' as OrderStatus,
  deliveryAddress: '123 Main St',
  paymentMethod: 'card',
  subtotal: 20,
  deliveryFee: 3.99,
  discount: 0,
  couponCode: null,
  total: 23.99,
  placedAt: '2026-01-01T00:00:00.000Z',
  items: [{ menuItemId: 5, name: 'Burger', quantity: 2, unitPrice: 10 }],
};

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('placeOrder', () => {
    it('sends a flattened item list and converts placedAt to a Date', (done) => {
      const input: PlaceOrderInput = {
        restaurantId: 1,
        items: [cartItem],
        deliveryAddress: '123 Main St',
        paymentMethod: 'card',
        couponCode: null,
      };

      service.placeOrder(input).subscribe((order) => {
        expect(order.placedAt).toEqual(new Date(apiOrder.placedAt));
        expect(order.id).toBe('ORD-42');
        expect(service.lastOrder()).toEqual(order);
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/orders`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        restaurantId: 1,
        deliveryAddress: '123 Main St',
        paymentMethod: 'card',
        couponCode: null,
        items: [{ menuItemId: 5, quantity: 2, unitPrice: 10 }],
      });
      req.flush(apiOrder);
    });
  });

  describe('getMyOrders', () => {
    it('maps every order in the list', (done) => {
      service.getMyOrders().subscribe((orders) => {
        expect(orders.length).toBe(1);
        expect(orders[0].placedAt).toBeInstanceOf(Date);
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/orders/mine`).flush([apiOrder]);
    });
  });

  describe('getAllOrders', () => {
    it('maps every order in the list', (done) => {
      service.getAllOrders().subscribe((orders) => {
        expect(orders.length).toBe(1);
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/orders`).flush([apiOrder]);
    });
  });

  describe('updateStatus', () => {
    it('PATCHes the status endpoint and returns the mapped order', (done) => {
      service.updateStatus('ORD-42', 'confirmed').subscribe((order) => {
        expect(order.status).toBe('confirmed');
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/orders/ORD-42/status`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ status: 'confirmed' });
      req.flush({ ...apiOrder, status: 'confirmed' });
    });
  });
});
