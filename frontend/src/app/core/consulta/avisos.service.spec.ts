import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { crearAviso, crearRespuestaAvisos } from '../../testing/fabricas';
import { AvisosService } from './avisos.service';
import { ConsultaCabeceraApiService } from './consulta-cabecera-api.service';

describe('AvisosService (HU-M07-04)', () => {
  let consultaCabeceraApi: jasmine.SpyObj<ConsultaCabeceraApiService>;
  let avisos: AvisosService;

  beforeEach(() => {
    consultaCabeceraApi = jasmine.createSpyObj<ConsultaCabeceraApiService>('ConsultaCabeceraApiService', [
      'obtenerAvisosPendientes',
    ]);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ConsultaCabeceraApiService, useValue: consultaCabeceraApi }],
    });
    avisos = TestBed.inject(AvisosService);
  });

  it('guarda los avisos del servidor y su mensaje cuando no hay nada (CA09)', () => {
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(of(crearRespuestaAvisos([crearAviso()])));
    avisos.pedirAvisosAlServidor();
    const conUnAviso = avisos.pendientes().length;
    const mensajeConAvisos = avisos.mensajeSinPendientes();

    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(
      of(crearRespuestaAvisos([], 'No hay nada pendiente')),
    );
    avisos.pedirAvisosAlServidor();

    expect(conUnAviso).toBe(1);
    expect(mensajeConAvisos).toBeNull();
    expect(avisos.pendientes()).toEqual([]);
    expect(avisos.mensajeSinPendientes()).toBe('No hay nada pendiente');
  });

  it('si falla, conserva lo que tenía y lo marca como desactualizado', () => {
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(of(crearRespuestaAvisos([crearAviso()])));
    avisos.pedirAvisosAlServidor();

    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(throwError(() => new Error('sin red')));
    avisos.pedirAvisosAlServidor();

    expect(avisos.pendientes().length).toBe(1);
    expect(avisos.ultimaLecturaFallo()).toBeTrue();
    expect(avisos.cargando()).toBeFalse();
  });

  it('al olvidar los avisos no queda nada del usuario anterior', () => {
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(of(crearRespuestaAvisos([crearAviso()])));
    avisos.pedirAvisosAlServidor();

    avisos.olvidarAvisosDelUsuario();

    expect(avisos.pendientes()).toEqual([]);
    expect(avisos.mensajeSinPendientes()).toBeNull();
    expect(avisos.ultimaLecturaFallo()).toBeFalse();
  });
});
