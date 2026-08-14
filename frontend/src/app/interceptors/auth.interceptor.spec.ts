import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';

const TOKEN_KEY = 'tablehop_token';
const SESSION_KEY = 'tablehop_current_user';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let navigateByUrl: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    navigateByUrl = jasmine.createSpy('navigateByUrl');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('attaches a Bearer token to outgoing requests when one is stored', () => {
    localStorage.setItem(TOKEN_KEY, 'tok-123');

    http.get('/api/thing').subscribe();

    const req = httpMock.expectOne('/api/thing');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok-123');
    req.flush({});
  });

  it('does not attach an Authorization header when no token is stored', () => {
    http.get('/api/thing').subscribe();

    const req = httpMock.expectOne('/api/thing');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('clears the session and redirects to /login on a 401 for an authenticated request', () => {
    localStorage.setItem(TOKEN_KEY, 'tok-123');
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: 1 }));

    http.get('/api/thing').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/thing');
    req.flush({ error: 'Invalid or expired token' }, { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('propagates the error to the caller after handling a 401', () => {
    localStorage.setItem(TOKEN_KEY, 'tok-123');
    let caughtStatus: number | undefined;

    http.get('/api/thing').subscribe({ error: (err) => (caughtStatus = err.status) });

    httpMock.expectOne('/api/thing').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(caughtStatus).toBe(401);
  });

  it('does not touch the session on a 401 for a request that never carried a token', () => {
    http.get('/api/thing').subscribe({ error: () => {} });

    httpMock.expectOne('/api/thing').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('does not redirect on non-401 errors', () => {
    localStorage.setItem(TOKEN_KEY, 'tok-123');

    http.get('/api/thing').subscribe({ error: () => {} });

    httpMock.expectOne('/api/thing').flush(null, { status: 500, statusText: 'Server Error' });

    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(localStorage.getItem(TOKEN_KEY)).toBe('tok-123');
  });
});
