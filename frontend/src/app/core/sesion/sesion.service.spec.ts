import { TestBed } from '@angular/core/testing';

import { crearRespuestaLogin } from '../../testing/fabricas';
import { SesionService } from './sesion.service';

describe('SesionService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('empieza sin sesión', () => {
    const sesion = TestBed.inject(SesionService);

    expect(sesion.autenticado()).toBeFalse();
    expect(sesion.rol()).toBeNull();
    expect(sesion.access).toBeNull();
    expect(sesion.vencimientoDelAccessEnMs).toBeNull();
  });

  it('guarda la sesión y la recupera al recargar la página', () => {
    const respuesta = crearRespuestaLogin('SUPERVISOR');
    TestBed.inject(SesionService).guardarSesionIniciada(respuesta);

    TestBed.resetTestingModule(); // como si se recargara la página
    const recuperada = TestBed.inject(SesionService);

    expect(recuperada.autenticado()).toBeTrue();
    expect(recuperada.rol()).toBe('SUPERVISOR');
    expect(recuperada.refresh).toBe(respuesta.refresh);
    expect(recuperada.vencimientoDelAccessEnMs).toBeGreaterThan(Date.now());
  });

  it('reemplaza el access sin tocar al usuario', () => {
    const sesion = TestBed.inject(SesionService);
    sesion.guardarSesionIniciada(crearRespuestaLogin());

    sesion.reemplazarAccess('nuevo');

    expect(sesion.access).toBe('nuevo');
    expect(sesion.usuario()?.username).toBe('admin.prueba');
  });

  it('marca la contraseña temporal pendiente (HU-M01-01 CA09)', () => {
    const sesion = TestBed.inject(SesionService);
    sesion.guardarSesionIniciada(crearRespuestaLogin());

    sesion.marcarClaveTemporalPendiente();

    expect(sesion.debeCambiarClave()).toBeTrue();
  });

  it('al olvidar la sesión borra también lo guardado en el navegador', () => {
    const sesion = TestBed.inject(SesionService);
    sesion.guardarSesionIniciada(crearRespuestaLogin());

    sesion.olvidarSesion();

    expect(sesion.autenticado()).toBeFalse();
    expect(localStorage.length).toBe(0);
  });

  it('sin sesión, reemplazar el access o marcar la contraseña no crea una sesión', () => {
    const sesion = TestBed.inject(SesionService);

    sesion.reemplazarAccess('nuevo');
    sesion.marcarClaveTemporalPendiente();

    expect(sesion.autenticado()).toBeFalse();
  });
});
