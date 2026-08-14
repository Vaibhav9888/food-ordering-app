import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { customerAuthGuard, adminGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('auth guards', () => {
  let isAdmin: jasmine.Spy;
  let isCustomer: jasmine.Spy;
  let createUrlTree: jasmine.Spy;
  const fakeUrlTree = {} as UrlTree;

  beforeEach(() => {
    isAdmin = jasmine.createSpy('isAdmin');
    isCustomer = jasmine.createSpy('isCustomer');
    createUrlTree = jasmine.createSpy('createUrlTree').and.returnValue(fakeUrlTree);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAdmin, isCustomer } },
        { provide: Router, useValue: { createUrlTree } },
      ],
    });
  });

  function runCustomerGuard(url = '/cart') {
    return TestBed.runInInjectionContext(() =>
      customerAuthGuard({} as any, { url } as any),
    );
  }

  function runAdminGuard() {
    return TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any));
  }

  describe('customerAuthGuard', () => {
    it('redirects admins to /admin instead of letting them into customer routes', () => {
      isAdmin.and.returnValue(true);
      isCustomer.and.returnValue(false);

      const result = runCustomerGuard();

      expect(createUrlTree).toHaveBeenCalledWith(['/admin']);
      expect(result).toBe(fakeUrlTree);
    });

    it('allows a logged-in customer through', () => {
      isAdmin.and.returnValue(false);
      isCustomer.and.returnValue(true);

      expect(runCustomerGuard()).toBe(true);
    });

    it('redirects anonymous visitors to /login with a redirect query param', () => {
      isAdmin.and.returnValue(false);
      isCustomer.and.returnValue(false);

      const result = runCustomerGuard('/checkout');

      expect(createUrlTree).toHaveBeenCalledWith(['/login'], { queryParams: { redirect: '/checkout' } });
      expect(result).toBe(fakeUrlTree);
    });
  });

  describe('adminGuard', () => {
    it('allows an admin through', () => {
      isAdmin.and.returnValue(true);
      expect(runAdminGuard()).toBe(true);
    });

    it('redirects non-admins to /login with redirect=/admin', () => {
      isAdmin.and.returnValue(false);

      const result = runAdminGuard();

      expect(createUrlTree).toHaveBeenCalledWith(['/login'], { queryParams: { redirect: '/admin' } });
      expect(result).toBe(fakeUrlTree);
    });
  });
});
