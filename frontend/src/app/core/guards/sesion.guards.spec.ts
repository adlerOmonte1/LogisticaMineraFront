import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';

import { Rol } from '@models/rol.model';
import { crearRespuestaLogin } from '../../testing/fabricas';
import { SesionService } from '../sesion/sesion.service';
import { claveTemporalGuard, invitadoGuard, permisoGuard, sesionGuard } from './sesion.guards';

describe('Guards de sesión', () => {
  let sesion: SesionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    sesion = TestBed.inject(SesionService);
  });

  afterEach(() => localStorage.clear());

  /** Ejecuta el guard y devuelve `true` si deja pasar, o la ruta a la que redirige. */
  function preguntarAlGuard(guard: CanActivateFn): boolean | string {
    const resultado = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as boolean | UrlTree;
    if (resultado instanceof UrlTree) {
      return TestBed.inject(Router).serializeUrl(resultado); // la redirección, como texto: '/login'
    }
    return resultado;
  }

  function entrarComo(rol: Rol, debeCambiarClave = false): void {
    sesion.guardarSesionIniciada(crearRespuestaLogin(rol, { debe_cambiar_clave: debeCambiarClave }));
  }

  it('sin sesión, lleva al inicio de sesión', () => {
    expect(preguntarAlGuard(sesionGuard)).toBe('/login');
    entrarComo('SUPERVISOR');
    expect(preguntarAlGuard(sesionGuard)).toBeTrue();
  });

  it('con sesión, el inicio de sesión lleva a la pantalla de entrada', () => {
    expect(preguntarAlGuard(invitadoGuard)).toBeTrue();
    entrarComo('SUPERVISOR');
    expect(preguntarAlGuard(invitadoGuard)).toBe('/inicio');
  });

  it('con la contraseña temporal pendiente, solo se puede cambiarla', () => {
    entrarComo('SUPERVISOR', true);
    expect(preguntarAlGuard(invitadoGuard)).toBe('/cuenta/clave');
    expect(preguntarAlGuard(claveTemporalGuard)).toBe('/cuenta/clave');
    entrarComo('SUPERVISOR');
    expect(preguntarAlGuard(claveTemporalGuard)).toBeTrue();
  });

  it('una ruta fuera del rol lleva a «Acción no autorizada» (HU-M01-03 CA02)', () => {
    entrarComo('SUPERVISOR');
    expect(preguntarAlGuard(permisoGuard('GESTIONAR_CATALOGO'))).toBe('/acceso-denegado');
    entrarComo('ADMINISTRATIVO');
    expect(preguntarAlGuard(permisoGuard('GESTIONAR_CATALOGO'))).toBeTrue();
  });
});
