import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { fakeLogin } from '../../testing/fake-login';
import { authInterceptor } from './auth.interceptor';
import { Session } from './session';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let session: Session;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    session = TestBed.inject(Session);
  });

  afterEach(() => backend.verify());

  it('com login, envia o token para a API', () => {
    const login = fakeLogin();
    session.start(login);

    void firstValueFrom(http.get('/api/conversas'));
    const request = backend.expectOne('/api/conversas');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${login.accessToken}`);
    request.flush([]);
  });

  it('sem login, não envia cabeçalho', () => {
    void firstValueFrom(http.get('/api/conversas'));
    const request = backend.expectOne('/api/conversas');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('401 com login encerra a sessão e leva para a tela de entrar', async () => {
    session.start(fakeLogin());
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const call = firstValueFrom(http.get('/api/conversas'));
    backend.expectOne('/api/conversas').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(call).rejects.toBeTruthy();
    expect(session.isLoggedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/entrar'], { queryParams: { expirada: 1 } });
  });

  it('401 no próprio login (senha errada) não mexe na sessão', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

    const call = firstValueFrom(http.post('/api/auth/login', {}));
    backend.expectOne('/api/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(call).rejects.toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
