import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { crearRespuestaLogin, crearToken } from '../../testing/fabricas';
import { ActividadUsuarioService } from './actividad-usuario.service';
import { RELOJ } from './reloj';
import { RenovacionSesionService } from './renovacion-sesion.service';
import { SesionApiService } from './sesion-api.service';
import { SesionService } from './sesion.service';

describe('RenovacionSesionService (D-F20)', () => {
  /** La hora fija de las pruebas, en milisegundos. */
  const AHORA = 2_000_000_000_000;
  const UN_MINUTO_MS = 60_000;
  let sesionApi: jasmine.SpyObj<SesionApiService>;
  let sesion: SesionService;

  /** Sesión abierta con un `access` que vence en `vencimientoDelAccess`, y el usuario activo. */
  function abrirSesionQueVence(
    vencimientoDelAccess: number,
    ultimaActividad = AHORA,
  ): RenovacionSesionService {
    sesionApi = jasmine.createSpyObj<SesionApiService>('SesionApiService', ['obtenerAccessRenovado']);
    TestBed.configureTestingModule({
      providers: [
        { provide: SesionApiService, useValue: sesionApi },
        { provide: RELOJ, useValue: () => AHORA },
        { provide: ActividadUsuarioService, useValue: { ultimaActividad } },
      ],
    });
    sesion = TestBed.inject(SesionService);
    sesion.guardarSesionIniciada({ ...crearRespuestaLogin(), access: crearToken(vencimientoDelAccess) });
    return TestBed.inject(RenovacionSesionService);
  }

  afterEach(() => localStorage.clear());

  it('no renueva si al access le quedan 25 minutos', () => {
    const renovacion = abrirSesionQueVence(AHORA + 25 * UN_MINUTO_MS);

    renovacion.renovarSiCorresponde().subscribe();

    expect(sesionApi.obtenerAccessRenovado).not.toHaveBeenCalled();
  });

  it('renueva si le queda un minuto, y guarda el access nuevo', () => {
    const renovacion = abrirSesionQueVence(AHORA + UN_MINUTO_MS);
    sesionApi.obtenerAccessRenovado.and.returnValue(of('access-nuevo'));

    renovacion.renovarSiCorresponde().subscribe();

    expect(sesionApi.obtenerAccessRenovado).toHaveBeenCalledOnceWith('refresh-de-prueba');
    expect(sesion.access).toBe('access-nuevo');
  });

  it('cinco peticiones a la vez comparten una sola renovación', () => {
    const renovacion = abrirSesionQueVence(AHORA + UN_MINUTO_MS);
    const respuestaDelServidor = new Subject<string>();
    sesionApi.obtenerAccessRenovado.and.returnValue(respuestaDelServidor);
    let peticionesQueSiguieron = 0;

    for (let peticion = 1; peticion <= 5; peticion++) {
      renovacion.renovarSiCorresponde().subscribe(() => peticionesQueSiguieron++);
    }
    respuestaDelServidor.next('access-nuevo');
    respuestaDelServidor.complete();

    expect(sesionApi.obtenerAccessRenovado).toHaveBeenCalledTimes(1);
    expect(peticionesQueSiguieron).toBe(5);
  });

  it('si la renovación falla, la petición sigue con el access que había', () => {
    const renovacion = abrirSesionQueVence(AHORA + UN_MINUTO_MS);
    const accessAnterior = sesion.access;
    sesionApi.obtenerAccessRenovado.and.returnValue(throwError(() => new Error('401')));
    let terminoSinError = false;

    renovacion.renovarSiCorresponde().subscribe({ complete: () => (terminoSinError = true) });

    expect(terminoSinError).toBeTrue();
    expect(sesion.access).toBe(accessAnterior);
  });
});
