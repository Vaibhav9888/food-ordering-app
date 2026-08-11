import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { MenuItem, Restaurant } from '../models/restaurant.model';
import { API_BASE_URL } from '../api-config';

interface ApiMenuItem {
  id: number;
  name: string;
  description: string;
  price: string;
  category: string;
  is_veg: boolean;
  image_url: string;
}

interface ApiRestaurant {
  id: number;
  name: string;
  cuisine: string[];
  rating: string;
  price_range: 1 | 2 | 3;
  delivery_time_minutes: number;
  address: string;
  image_url: string;
  description: string;
  menu?: ApiMenuItem[];
}

function toMenuItem(m: ApiMenuItem): MenuItem {
  return {
    id: m.id,
    name: m.name,
    description: m.description,
    price: Number(m.price),
    category: m.category,
    isVeg: m.is_veg,
    imageUrl: m.image_url,
  };
}

function toRestaurant(r: ApiRestaurant): Restaurant {
  return {
    id: r.id,
    name: r.name,
    cuisine: r.cuisine,
    rating: Number(r.rating),
    priceRange: r.price_range,
    deliveryTimeMinutes: r.delivery_time_minutes,
    address: r.address,
    imageUrl: r.image_url,
    description: r.description,
    menu: (r.menu ?? []).map(toMenuItem),
  };
}

@Injectable({
  providedIn: 'root',
})
export class RestaurantService {
  private readonly http = inject(HttpClient);

  private readonly restaurants$ = this.http.get<ApiRestaurant[]>(`${API_BASE_URL}/restaurants`).pipe(
    map((rows) => rows.map(toRestaurant)),
    shareReplay(1),
  );

  getRestaurants(): Observable<Restaurant[]> {
    return this.restaurants$;
  }

  getRestaurantById(id: number): Observable<Restaurant | undefined> {
    return this.http.get<ApiRestaurant>(`${API_BASE_URL}/restaurants/${id}`).pipe(
      map(toRestaurant),
      catchError(() => of(undefined)),
    );
  }
}
