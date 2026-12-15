import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { Router } from '@angular/router';

import { ErrorApi } from '@models/error-api.model';
import { crearRespuestaLogin } from '../../testing/fabricas';
import { contextoSinSesion } from '../http/contexto-http';
import { NotificacionService } from '../notificacion/notificacion.service';
import { AutenticacionService, RUTA_CAMBIO_CLAVE } from '../sesion/autenticacion.service';
import { SesionService } from '../sesion/sesion.service';
import { erroresInterceptor } from './errores.interceptor';

describe('erroresInterceptor (D-23)', () => {
  let http: HttpClient;
  let servidorFalso: HttpTestingController;
  let autenticacion: jasmine.SpyObj<AutenticacionService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;
  let router: jasmine.SpyObj<Router>;
  let sesion: SesionService;

  beforeEach(() => {
    autenticacion = jasmine.createSpyObj<AutenticacionService>('AutenticacionService', ['expirarSesion']);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', ['mostrarError']);
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
        { provide: AutenticacionService, useValue: autenticacion },
        { provide: NotificacionService, useValue: notificacion },
        { provide: Router, useValue: router },
      ],
    });
    sesion = TestBed.inject(SesionService);
    sesion.guardarSesionIniciada(crearRespuestaLogin());
    http = TestBed.inject(HttpClient);
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.clear());

  /** Pide `url`, el servidor falso responde con ese `status` y ese cuerpo, y devuelve el error recibido. */
  function pedirYQueElServidorRechace(
    url: string,
    status: number,
    cuerpo: string | object,
  ): ErrorApi | undefined {
    let errorRecibido: ErrorApi | undefined;
    http.get(url).subscribe({ error: (error: ErrorApi) => (errorRecibido = error) });
    servidorFalso.expectOne(url).flush(cuerpo, { status, statusText: 'Rechazo' });
    flushMicrotasks(); // la traducción del error es asíncrona
    return errorRecibido;
  }

  it('entrega siempre un ErrorApi con el mensaje literal del servidor', fakeAsync(() => {
    const cuerpo = { codigo: 'YA_ANULADO', mensaje: 'El ingreso ya fue anulado', detalles: {} };

    const error = pedirYQueElServidorRechace('/api/v1/ingresos/7/', 409, cuerpo);

    expect(error).toEqual(jasmine.any(ErrorApi));
    expect(error?.mensaje).toBe('El ingreso ya fue anulado');
    expect(notificacion.mostrarError).not.toHaveBeenCalled();
  }));

  it('un 401 con sesión la expira con el mensaje del servidor (HU-M01-01 CA06)', fakeAsync(() => {
    const cuerpo = {
      codigo: 'SESION_EXPIRADA',
      mensaje: 'Su sesión ha expirado. Ingrese nuevamente',
      detalles: {},
    };

    pedirYQueElServidorRechace('/api/v1/ingresos/', 401, cuerpo);

    expect(autenticacion.expirarSesion).toHaveBeenCalledWith('Su sesión ha expirado. Ingrese nuevamente');
  }));

  it('un 401 del inicio de sesión no expira nada: lo muestra la pantalla', fakeAsync(() => {
    const cuerpo = {
      codigo: 'CREDENCIALES_INVALIDAS',
      mensaje: 'Usuario o contraseña incorrectos',
      detalles: {},
    };

    http
      .post('/api/v1/auth/login/', {}, { context: contextoSinSesion() })
      .subscribe({ error: () => undefined });
    servidorFalso.expectOne('/api/v1/auth/login/').flush(cuerpo, { status: 401, statusText: 'Rechazo' });
    flushMicrotasks();

    expect(autenticacion.expirarSesion).not.toHaveBeenCalled();
  }));

  it('la contraseña temporal pendiente lleva a cambiarla (HU-M01-01 CA09)', fakeAsync(() => {
    const cuerpo = {
      codigo: 'CLAVE_TEMPORAL_PENDIENTE',
      mensaje: 'Debe cambiar la contraseña temporal antes de continuar',
      detalles: {},
    };

    pedirYQueElServidorRechace('/api/v1/ingresos/', 403, cuerpo);

    expect(sesion.debeCambiarClave()).toBeTrue();
    expect(router.navigateByUrl).toHaveBeenCalledWith(RUTA_CAMBIO_CLAVE);
  }));

  it('avisa el 403 de un rol sin permiso y la falla del servidor', fakeAsync(() => {
    const rolSinPermiso = { codigo: 'ACCION_NO_AUTORIZADA', mensaje: 'Acción no autorizada', detalles: {} };

    pedirYQueElServidorRechace('/api/v1/usuarios/', 403, rolSinPermiso);
    pedirYQueElServidorRechace('/api/v1/consolidacion/', 500, 'error');

    expect(notificacion.mostrarError).toHaveBeenCalledWith('Acción no autorizada');
    expect(notificacion.mostrarError).toHaveBeenCalledTimes(2);
  }));
});
