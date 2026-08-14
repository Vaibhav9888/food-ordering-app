import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CouponService } from './coupon.service';
import { API_BASE_URL } from '../api-config';
import { Coupon } from '../models/coupon.model';

const coupon: Coupon = {
  code: 'SAVE10',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 20,
  expiryDate: '2999-01-01T00:00:00.000Z',
  usageLimit: 5,
  usageCount: 0,
  active: true,
};

describe('CouponService', () => {
  let service: CouponService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CouponService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('loadAll', () => {
    it('truncates the expiry date to YYYY-MM-DD and populates the coupons signal', (done) => {
      service.loadAll().subscribe((coupons) => {
        expect(coupons[0].expiryDate).toBe('2999-01-01');
        expect(service.coupons()[0].expiryDate).toBe('2999-01-01');
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush([coupon]);
    });
  });

  describe('create', () => {
    it('reports success and reloads the coupon list', (done) => {
      service.create(coupon).subscribe((result) => {
        expect(result).toEqual({ success: true, message: 'Coupon created.' });
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush(coupon);
      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush([coupon]);
    });

    it('reports the server error message on failure', (done) => {
      service.create(coupon).subscribe((result) => {
        expect(result).toEqual({ success: false, message: 'A coupon with this code already exists.' });
        done();
      });

      httpMock
        .expectOne(`${API_BASE_URL}/coupons`)
        .flush({ error: 'A coupon with this code already exists.' }, { status: 409, statusText: 'Conflict' });
    });
  });

  describe('update', () => {
    it('reports success and reloads the coupon list', (done) => {
      service.update('SAVE10', coupon).subscribe((result) => {
        expect(result).toEqual({ success: true, message: 'Coupon updated.' });
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/coupons/SAVE10`).flush(coupon);
      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush([coupon]);
    });

    it('reports failure with a fallback message when the server gives none', (done) => {
      service.update('SAVE10', coupon).subscribe((result) => {
        expect(result).toEqual({ success: false, message: 'Could not update coupon.' });
        done();
      });

      httpMock.expectOne(`${API_BASE_URL}/coupons/SAVE10`).flush(null, { status: 500, statusText: 'Server Error' });
    });
  });

  describe('toggleActive', () => {
    it('PATCHes the toggle endpoint and reloads the list', () => {
      service.toggleActive('SAVE10');

      const toggleReq = httpMock.expectOne(`${API_BASE_URL}/coupons/SAVE10/toggle`);
      expect(toggleReq.request.method).toBe('PATCH');
      toggleReq.flush({ ...coupon, active: false });

      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush([{ ...coupon, active: false }]);
      expect(service.coupons()[0].active).toBe(false);
    });
  });

  describe('delete', () => {
    it('DELETEs the coupon and reloads the list', () => {
      service.delete('SAVE10');

      const req = httpMock.expectOne(`${API_BASE_URL}/coupons/SAVE10`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
      httpMock.expectOne(`${API_BASE_URL}/coupons`).flush([]);
    });
  });

  describe('validateForOrder', () => {
    it('POSTs the code and subtotal and returns the raw validation result', (done) => {
      service.validateForOrder('SAVE10', 50).subscribe((result) => {
        expect(result).toEqual({ valid: true, message: 'Coupon applied!', discountAmount: 5 });
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/coupons/validate`);
      expect(req.request.body).toEqual({ code: 'SAVE10', subtotal: 50 });
      req.flush({ valid: true, message: 'Coupon applied!', discountAmount: 5 });
    });
  });
});
