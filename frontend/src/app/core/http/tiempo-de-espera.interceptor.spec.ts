import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { Router } from '@angular/router';

import { ErrorApi } from '@models/error-api.model';
import { erroresInterceptor } from '../errores/errores.interceptor';
import { TEXTO_ERROR } from '../errores/textos-error';
import { NotificacionService } from '../notificacion/notificacion.service';
import { AutenticacionService } from '../sesion/autenticacion.service';
import { TIEMPO_MAXIMO_DE_ESPERA_MS, tiempoDeEsperaInterceptor } from './tiempo-de-espera.interceptor';

describe('tiempoDeEsperaInterceptor (DR-7, DEF-F002)', () => {
  let http: HttpClient;
  let servidorFalso: HttpTestingController;
  let notificacion: jasmine.SpyObj<NotificacionService>;

  beforeEach(() => {
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', ['mostrarError']);
    TestBed.configureTestingModule({
      providers: [
        // El mismo orden que en app.config.ts: el corte pasa por la traducción de errores.
        provideHttpClient(withInterceptors([erroresInterceptor, tiempoDeEsperaInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificacionService, useValue: notificacion },
        {
          provide: AutenticacionService,
          useValue: jasmine.createSpyObj('AutenticacionService', ['expirarSesion']),
        },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigateByUrl']) },
      ],
    });
    http = TestBed.inject(HttpClient);
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  it('un pedido que no responde se corta a los 30 s y se avisa (DR-7)', fakeAsync(() => {
    let errorRecibido: ErrorApi | undefined;
    http.get('/api/v1/consulta/inicio/').subscribe({ error: (error: ErrorApi) => (errorRecibido = error) });
    const peticion = servidorFalso.expectOne('/api/v1/consulta/inicio/');

    tick(TIEMPO_MAXIMO_DE_ESPERA_MS);
    flushMicrotasks();

    expect(peticion.cancelled).toBeTrue();
    expect(errorRecibido?.esDeRed).toBeTrue();
    expect(errorRecibido?.mensaje).toBe(TEXTO_ERROR.tiempoAgotado);
    expect(notificacion.mostrarError).toHaveBeenCalledOnceWith(TEXTO_ERROR.tiempoAgotado);
  }));

  it('un pedido que responde a los 29 s llega como siempre', fakeAsync(() => {
    let respuestaRecibida: unknown;
    http.get('/api/v1/consulta/inicio/').subscribe((respuesta) => (respuestaRecibida = respuesta));
    const peticion = servidorFalso.expectOne('/api/v1/consulta/inicio/');

    tick(TIEMPO_MAXIMO_DE_ESPERA_MS - 1000);
    peticion.flush({ fecha: '2026-12-15' });
    tick(1000);

    expect(respuestaRecibida).toEqual({ fecha: '2026-12-15' });
    expect(notificacion.mostrarError).not.toHaveBeenCalled();
  }));
});
