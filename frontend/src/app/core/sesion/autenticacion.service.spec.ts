import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { crearRespuestaLogin, crearUsuarioSesion } from '../../testing/fabricas';
import {
  AutenticacionService,
  RUTA_CAMBIO_CLAVE,
  RUTA_INICIO_SESION,
  RUTA_PRINCIPAL,
  elegirRutaDeEntrada,
} from './autenticacion.service';
import { SesionApiService } from './sesion-api.service';
import { SesionService } from './sesion.service';

describe('elegirRutaDeEntrada', () => {
  it('con la contraseña temporal lleva a cambiarla; sin ella, al inicio (HU-M01-01 CA01 y CA09)', () => {
    expect(elegirRutaDeEntrada(true)).toBe(RUTA_CAMBIO_CLAVE);
    expect(elegirRutaDeEntrada(false)).toBe(RUTA_PRINCIPAL);
  });
});

describe('AutenticacionService', () => {
  let sesionApi: jasmine.SpyObj<SesionApiService>;
  let router: jasmine.SpyObj<Router>;
  let autenticacion: AutenticacionService;
  let sesion: SesionService;

  beforeEach(() => {
    sesionApi = jasmine.createSpyObj<SesionApiService>('SesionApiService', [
      'obtenerSesionConCredenciales',
      'anularTokenDeRenovacion',
      'obtenerAccessRenovado',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    TestBed.configureTestingModule({
      providers: [
        { provide: SesionApiService, useValue: sesionApi },
        { provide: Router, useValue: router },
      ],
    });
    autenticacion = TestBed.inject(AutenticacionService);
    sesion = TestBed.inject(SesionService);
  });

  afterEach(() => localStorage.clear());

  it('inicia la sesión y devuelve el usuario', () => {
    sesionApi.obtenerSesionConCredenciales.and.returnValue(of(crearRespuestaLogin('SUPERVISOR')));
    let rolRecibido: string | undefined;

    autenticacion
      .iniciarSesion({ username: 'u', password: 'p' })
      .subscribe((usuario) => (rolRecibido = usuario.rol));

    expect(rolRecibido).toBe('SUPERVISOR');
    expect(sesion.autenticado()).toBeTrue();
  });

  it('lleva al cambio de contraseña si la tiene temporal (HU-M01-01 CA09)', () => {
    const conClaveTemporal = crearUsuarioSesion({ debe_cambiar_clave: true });
    const conClaveDefinitiva = crearUsuarioSesion();

    expect(autenticacion.elegirRutaDeEntradaDelUsuario(conClaveTemporal)).toBe(RUTA_CAMBIO_CLAVE);
    expect(autenticacion.elegirRutaDeEntradaDelUsuario(conClaveDefinitiva)).toBe(RUTA_PRINCIPAL);
  });

  it('cierra la sesión anulando el refresh en el servidor (HU-M01-01 CA05)', () => {
    sesion.guardarSesionIniciada(crearRespuestaLogin());
    sesionApi.anularTokenDeRenovacion.and.returnValue(of(undefined));

    autenticacion.cerrarSesion().subscribe();

    expect(sesionApi.anularTokenDeRenovacion).toHaveBeenCalledWith('refresh-de-prueba');
    expect(sesion.autenticado()).toBeFalse();
    expect(router.navigateByUrl).toHaveBeenCalledWith(RUTA_INICIO_SESION);
  });

  it('cierra igual si el servidor falla, y guarda el motivo para el inicio de sesión', () => {
    sesion.guardarSesionIniciada(crearRespuestaLogin());
    sesionApi.anularTokenDeRenovacion.and.returnValue(throwError(() => new Error('sin red')));

    autenticacion.cerrarSesion('Contraseña cambiada. Inicie sesión nuevamente').subscribe();

    expect(sesion.autenticado()).toBeFalse();
    expect(autenticacion.motivoCierre()).toBe('Contraseña cambiada. Inicie sesión nuevamente');
  });

  it('expira la sesión con el mensaje del servidor, sin pedirle nada', () => {
    sesion.guardarSesionIniciada(crearRespuestaLogin());

    autenticacion.expirarSesion('Su sesión ha expirado. Ingrese nuevamente');

    expect(sesionApi.anularTokenDeRenovacion).not.toHaveBeenCalled();
    expect(autenticacion.motivoCierre()).toBe('Su sesión ha expirado. Ingrese nuevamente');
  });

  it('el motivo del cierre se descarta al leerlo', () => {
    autenticacion.expirarSesion('Su sesión ha expirado. Ingrese nuevamente');

    autenticacion.descartarMotivoDeCierre();

    expect(autenticacion.motivoCierre()).toBeNull();
  });
});
