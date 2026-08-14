import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { MenuItem } from '../models/restaurant.model';

function menuItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: 1,
    name: 'Burger',
    description: 'Tasty',
    price: 10,
    category: 'Mains',
    isVeg: false,
    imageUrl: '',
    ...overrides,
  };
}

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('starts empty', () => {
    expect(service.items()).toEqual([]);
    expect(service.itemCount()).toBe(0);
    expect(service.subtotal()).toBe(0);
    expect(service.deliveryFee()).toBe(0);
    expect(service.total()).toBe(0);
    expect(service.restaurantId()).toBeNull();
  });

  it('adds a new item to the cart with quantity 1', () => {
    service.addItem(1, 'Pizza Place', menuItem());

    expect(service.items()).toEqual([
      { restaurantId: 1, restaurantName: 'Pizza Place', menuItem: menuItem(), quantity: 1 },
    ]);
    expect(service.itemCount()).toBe(1);
  });

  it('increments quantity when the same menu item is added again', () => {
    service.addItem(1, 'Pizza Place', menuItem());
    service.addItem(1, 'Pizza Place', menuItem());

    expect(service.items().length).toBe(1);
    expect(service.items()[0].quantity).toBe(2);
  });

  it('adds a second distinct menu item as a separate line', () => {
    service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));
    service.addItem(1, 'Pizza Place', menuItem({ id: 2, name: 'Fries', price: 4 }));

    expect(service.items().length).toBe(2);
    expect(service.itemCount()).toBe(2);
  });

  it('computes subtotal, deliveryFee, and total from cart contents', () => {
    service.addItem(1, 'Pizza Place', menuItem({ id: 1, price: 10 }));
    service.updateQuantity(1, 3);
    service.addItem(1, 'Pizza Place', menuItem({ id: 2, price: 5 }));

    expect(service.subtotal()).toBe(35); // 10*3 + 5*1
    expect(service.deliveryFee()).toBe(3.99);
    expect(service.total()).toBeCloseTo(38.99);
  });

  it('tracks the restaurantId of the items currently in the cart', () => {
    expect(service.restaurantId()).toBeNull();
    service.addItem(7, 'Sushi Spot', menuItem());
    expect(service.restaurantId()).toBe(7);
  });

  describe('adding an item from a different restaurant', () => {
    it('clears the cart and starts fresh when the user confirms', () => {
      spyOn(window, 'confirm').and.returnValue(true);
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));

      service.addItem(2, 'Sushi Spot', menuItem({ id: 99, name: 'Roll' }));

      expect(window.confirm).toHaveBeenCalled();
      expect(service.items().length).toBe(1);
      expect(service.items()[0].restaurantId).toBe(2);
    });

    it('leaves the cart untouched when the user cancels', () => {
      spyOn(window, 'confirm').and.returnValue(false);
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));

      service.addItem(2, 'Sushi Spot', menuItem({ id: 99, name: 'Roll' }));

      expect(service.items().length).toBe(1);
      expect(service.items()[0].restaurantId).toBe(1);
    });
  });

  describe('updateQuantity', () => {
    it('updates the quantity of an existing item', () => {
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));
      service.updateQuantity(1, 5);
      expect(service.items()[0].quantity).toBe(5);
    });

    it('removes the item when the quantity is set to zero', () => {
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));
      service.updateQuantity(1, 0);
      expect(service.items()).toEqual([]);
    });

    it('removes the item when the quantity is negative', () => {
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));
      service.updateQuantity(1, -2);
      expect(service.items()).toEqual([]);
    });
  });

  describe('removeItem', () => {
    it('removes only the targeted item', () => {
      service.addItem(1, 'Pizza Place', menuItem({ id: 1 }));
      service.addItem(1, 'Pizza Place', menuItem({ id: 2, name: 'Fries' }));

      service.removeItem(1);

      expect(service.items().length).toBe(1);
      expect(service.items()[0].menuItem.id).toBe(2);
    });
  });

  describe('clear', () => {
    it('empties the cart', () => {
      service.addItem(1, 'Pizza Place', menuItem());
      service.clear();
      expect(service.items()).toEqual([]);
      expect(service.restaurantId()).toBeNull();
    });
  });
});
