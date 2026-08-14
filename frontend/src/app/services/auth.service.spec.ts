import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../api-config';
import { User } from '../models/user.model';

const TOKEN_KEY = 'tablehop_token';
const SESSION_KEY = 'tablehop_current_user';

const customer: User = { id: 1, name: 'Ada', email: 'ada@b.com', role: 'customer' };
const admin: User = { id: 2, name: 'Sam', email: 'sam@b.com', role: 'admin' };

describe('AuthService', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    httpMock?.verify();
    localStorage.clear();
  });

  function setup(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  it('starts with no user when localStorage is empty', () => {
    const service = setup();
    expect(service.currentUser()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    httpMock.expectNone(`${API_BASE_URL}/auth/me`);
  });

  it('optimistically restores the cached user without waiting on the network', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(customer));
    const service = setup();

    // No token was stored, so no confirmation request should be made.
    expect(service.currentUser()).toEqual(customer);
    httpMock.expectNone(`${API_BASE_URL}/auth/me`);
  });

  it('confirms the cached session against /auth/me and refreshes it on success', () => {
    localStorage.setItem(TOKEN_KEY, 'stale-token');
    localStorage.setItem(SESSION_KEY, JSON.stringify(customer));
    const service = setup();

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/me`);
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
    expect(localStorage.getItem(SESSION_KEY)).toBe(JSON.stringify(admin));
  });

  it('clears the session when /auth/me reports the token is no longer valid', () => {
    localStorage.setItem(TOKEN_KEY, 'expired-token');
    localStorage.setItem(SESSION_KEY, JSON.stringify(customer));
    const service = setup();

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/me`);
    req.flush({ error: 'Invalid or expired token' }, { status: 401, statusText: 'Unauthorized' });

    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('ignores unparsable cached session data instead of throwing', () => {
    localStorage.setItem(SESSION_KEY, '{not-json');
    const service = setup();
    expect(service.currentUser()).toBeNull();
  });

  describe('login', () => {
    it('stores the session and reports success on valid credentials', (done) => {
      const service = setup();

      service.login('ada@b.com', 'password').subscribe((result) => {
        expect(result).toEqual({ success: true, message: 'Logged in successfully.' });
        expect(service.currentUser()).toEqual(customer);
        expect(localStorage.getItem(TOKEN_KEY)).toBe('tok-123');
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'ada@b.com', password: 'password' });
      req.flush({ token: 'tok-123', user: customer });
    });

    it('reports failure with the server message on invalid credentials', (done) => {
      const service = setup();

      service.login('ada@b.com', 'wrong').subscribe((result) => {
        expect(result).toEqual({ success: false, message: 'Invalid email or password.' });
        expect(service.currentUser()).toBeNull();
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
      req.flush({ error: 'Invalid email or password.' }, { status: 401, statusText: 'Unauthorized' });
    });

    it('falls back to a generic message when the server gives none', (done) => {
      const service = setup();

      service.login('ada@b.com', 'wrong').subscribe((result) => {
        expect(result.message).toBe('Invalid email or password.');
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
      req.flush(null, { status: 500, statusText: 'Server Error' });
    });
  });

  describe('register', () => {
    it('stores the session and reports success', (done) => {
      const service = setup();

      service.register('Ada', 'ada@b.com', 'password').subscribe((result) => {
        expect(result).toEqual({ success: true, message: 'Account created successfully.' });
        expect(service.currentUser()).toEqual(customer);
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/auth/register`);
      expect(req.request.body).toEqual({ name: 'Ada', email: 'ada@b.com', password: 'password' });
      req.flush({ token: 'tok-123', user: customer });
    });

    it('reports failure with the server message', (done) => {
      const service = setup();

      service.register('Ada', 'taken@b.com', 'password').subscribe((result) => {
        expect(result).toEqual({ success: false, message: 'An account with this email already exists.' });
        done();
      });

      const req = httpMock.expectOne(`${API_BASE_URL}/auth/register`);
      req.flush(
        { error: 'An account with this email already exists.' },
        { status: 409, statusText: 'Conflict' },
      );
    });
  });

  describe('logout', () => {
    it('clears the current user and localStorage', () => {
      localStorage.setItem(TOKEN_KEY, 'tok-123');
      localStorage.setItem(SESSION_KEY, JSON.stringify(customer));
      const service = setup();

      service.logout();

      expect(service.currentUser()).toBeNull();
      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem(SESSION_KEY)).toBeNull();

      httpMock.expectOne(`${API_BASE_URL}/auth/me`).flush(customer);
    });
  });

  describe('role computed signals', () => {
    it('reflects admin role', () => {
      localStorage.setItem(SESSION_KEY, JSON.stringify(admin));
      const service = setup();
      expect(service.isAdmin()).toBe(true);
      expect(service.isCustomer()).toBe(false);
      expect(service.isLoggedIn()).toBe(true);
    });

    it('reflects customer role', () => {
      localStorage.setItem(SESSION_KEY, JSON.stringify(customer));
      const service = setup();
      expect(service.isAdmin()).toBe(false);
      expect(service.isCustomer()).toBe(true);
    });
  });
});
