import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { Coupon, CouponValidationResult } from '../models/coupon.model';
import { API_BASE_URL } from '../api-config';

export interface CouponSaveResult {
  success: boolean;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class CouponService {
  private readonly http = inject(HttpClient);

  private readonly _coupons = signal<Coupon[]>([]);
  readonly coupons = this._coupons.asReadonly();

  loadAll(): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(`${API_BASE_URL}/coupons`).pipe(
      map((coupons) => coupons.map((c) => ({ ...c, expiryDate: c.expiryDate.slice(0, 10) }))),
      tap((coupons) => this._coupons.set(coupons)),
    );
  }

  create(coupon: Coupon): Observable<CouponSaveResult> {
    return this.http.post<Coupon>(`${API_BASE_URL}/coupons`, coupon).pipe(
      tap(() => this.loadAll().subscribe()),
      map(() => ({ success: true, message: 'Coupon created.' })),
      catchError((err) =>
        of({ success: false, message: err.error?.error ?? 'Could not create coupon.' }),
      ),
    );
  }

  update(code: string, coupon: Coupon): Observable<CouponSaveResult> {
    return this.http.put<Coupon>(`${API_BASE_URL}/coupons/${code}`, coupon).pipe(
      tap(() => this.loadAll().subscribe()),
      map(() => ({ success: true, message: 'Coupon updated.' })),
      catchError((err) =>
        of({ success: false, message: err.error?.error ?? 'Could not update coupon.' }),
      ),
    );
  }

  toggleActive(code: string): void {
    this.http
      .patch<Coupon>(`${API_BASE_URL}/coupons/${code}/toggle`, {})
      .subscribe(() => this.loadAll().subscribe());
  }

  delete(code: string): void {
    this.http.delete(`${API_BASE_URL}/coupons/${code}`).subscribe(() => this.loadAll().subscribe());
  }

  validateForOrder(code: string, subtotal: number): Observable<CouponValidationResult> {
    return this.http.post<CouponValidationResult>(`${API_BASE_URL}/coupons/validate`, { code, subtotal });
  }
}
