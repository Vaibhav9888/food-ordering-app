import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RestaurantService } from './restaurant.service';
import { API_BASE_URL } from '../api-config';

const apiRestaurant = {
  id: 1,
  name: 'Pizza Place',
  cuisine: ['Italian'],
  rating: '4.5',
  price_range: 2 as const,
  delivery_time_minutes: 30,
  address: '1 Main St',
  image_url: 'pizza.jpg',
  description: 'Great pizza',
  menu: [
    {
      id: 10,
      name: 'Margherita',
      description: 'Classic',
      price: '12.50',
      category: 'Pizza',
      is_veg: true,
      image_url: 'margherita.jpg',
    },
  ],
};

describe('RestaurantService', () => {
  let service: RestaurantService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RestaurantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('getRestaurants', () => {
    it('maps snake_case API fields to camelCase and coerces numeric strings', (done) => {
      service.getRestaurants().subscribe((restaurants) => {
        expect(restaurants).toEqual([
          {
            id: 1,
            name: 'Pizza Place',
            cuisine: ['Italian'],
            rating: 4.5,
            priceRange: 2,
            deliveryTimeMinutes: 30,
            address: '1 Main St',
            imageUrl: 'pizza.jpg',
            description: 'Great pizza',
            menu: [
              {
                id: 10,
                name: 'Margherita',
                description: 'Classic',
                price: 12.5,
                category: 'Pizza',
                isVeg: true,
                imageUrl: 'margherita.jpg',
              },
            ],
          },
        ]);
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/restaurants`).flush([apiRestaurant]);
    });

    it('defaults menu to an empty array when the API omits it', (done) => {
      const { menu, ...withoutMenu } = apiRestaurant;
      service.getRestaurants().subscribe((restaurants) => {
        expect(restaurants[0].menu).toEqual([]);
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/restaurants`).flush([withoutMenu]);
    });

    it('shares the underlying request across multiple subscribers', () => {
      let firstCount = 0;
      let secondCount = 0;
      service.getRestaurants().subscribe(() => firstCount++);
      service.getRestaurants().subscribe(() => secondCount++);

      httpMock.expectOne(`${API_BASE_URL}/restaurants`).flush([apiRestaurant]);

      expect(firstCount).toBe(1);
      expect(secondCount).toBe(1);
      httpMock.verify();
    });
  });

  describe('getRestaurantById', () => {
    it('maps the single restaurant response', (done) => {
      service.getRestaurantById(1).subscribe((restaurant) => {
        expect(restaurant?.name).toBe('Pizza Place');
        expect(restaurant?.rating).toBe(4.5);
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/restaurants/1`).flush(apiRestaurant);
    });

    it('resolves to undefined instead of erroring when the restaurant is not found', (done) => {
      service.getRestaurantById(999).subscribe((restaurant) => {
        expect(restaurant).toBeUndefined();
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/restaurants/999`).flush(null, { status: 404, statusText: 'Not Found' });
    });
  });
});
