import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { API_URL } from '../http/api-url.token';
import { PETICION_SIN_SESION } from '../http/contexto-http';
import { TIEMPO_MAXIMO_DE_ESPERA_MS } from '../http/tiempo-de-espera.interceptor';
import { SesionApiService } from './sesion-api.service';

describe('SesionApiService (docs/contrato-api.md §2.1)', () => {
  let sesionApi: SesionApiService;
  let servidorFalso: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    sesionApi = TestBed.inject(SesionApiService);
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidorFalso.verify());

  it('inicia sesión marcando la petición como sin sesión', () => {
    sesionApi.obtenerSesionConCredenciales({ username: 'u', password: 'p' }).subscribe();

    const peticion = servidorFalso.expectOne('/api/v1/auth/login/');

    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.context.get(PETICION_SIN_SESION)).toBeTrue();
    peticion.flush({});
  });

  it('al cerrar sesión envía el refresh para que el servidor lo anule', () => {
    sesionApi.anularTokenDeRenovacion('r').subscribe();

    const peticion = servidorFalso.expectOne('/api/v1/auth/logout/');

    expect(peticion.request.body).toEqual({ refresh: 'r' });
    peticion.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('renueva y devuelve solo el access', () => {
    let accessRecibido = '';

    sesionApi.obtenerAccessRenovado('r').subscribe((access) => (accessRecibido = access));
    servidorFalso.expectOne('/api/v1/auth/refresh/').flush({ access: 'nuevo' });

    expect(accessRecibido).toBe('nuevo');
  });

  it('una renovación que no responde se corta a los 30 s, como cualquier pedido (DEF-F002)', fakeAsync(() => {
    let fallo = false;
    sesionApi.obtenerAccessRenovado('r').subscribe({ error: () => (fallo = true) });
    const peticion = servidorFalso.expectOne('/api/v1/auth/refresh/');

    tick(TIEMPO_MAXIMO_DE_ESPERA_MS);

    expect(fallo).toBeTrue();
    expect(peticion.cancelled).toBeTrue();
  }));
});
