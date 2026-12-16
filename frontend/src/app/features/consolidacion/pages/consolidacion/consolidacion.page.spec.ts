import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';

import { DescargaService } from '@core/http/descarga.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { RELOJ } from '@core/sesion/reloj';
import { Consolidado, Periodo } from '@models/consolidacion.model';
import { ErrorApi } from '@models/error-api.model';
import { estabilizar } from '../../../../testing/estabilizar';
import { crearConsolidado } from '../../../../testing/fabricas';
import { ConsolidacionApiService } from '../../data-access/consolidacion-api.service';
import { ConsolidacionPage, leerPeriodoDeLaUrl } from './consolidacion.page';

/** «Hoy» en estas pruebas: el 9 de diciembre de 2026 a las 10:00 de Lima. */
const NUEVE_DE_DICIEMBRE_DE_2026 = Date.parse('2026-12-09T10:00:00-05:00');
const DICIEMBRE_DE_2026: Periodo = { anio: 2026, mes: 12 };

/** El periodo que trae la URL; un dato ausente llega como `undefined`, igual que con el router. */
interface PeriodoDeLaUrl {
  anio?: string;
  mes?: string;
}

/** El texto de un elemento marcado con `data-prueba`, con los espacios de la plantilla juntados. */
function leerTextoMarcado(raiz: HTMLElement, marca: string): string {
  const elemento = raiz.querySelector(`[data-prueba="${marca}"]`);
  return (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('leerPeriodoDeLaUrl', () => {
  it('lee el año y el mes de la URL', () => {
    expect(leerPeriodoDeLaUrl('2026', '10', DICIEMBRE_DE_2026)).toEqual({ anio: 2026, mes: 10 });
  });

  it('sin periodo, o con uno que no es un mes válido, usa el mes en curso', () => {
    expect(leerPeriodoDeLaUrl(undefined, undefined, DICIEMBRE_DE_2026)).toEqual(DICIEMBRE_DE_2026);
    expect(leerPeriodoDeLaUrl(undefined, '10', DICIEMBRE_DE_2026)).toEqual(DICIEMBRE_DE_2026);
    expect(leerPeriodoDeLaUrl('2026', '13', DICIEMBRE_DE_2026)).toEqual(DICIEMBRE_DE_2026);
    expect(leerPeriodoDeLaUrl('2026', '0', DICIEMBRE_DE_2026)).toEqual(DICIEMBRE_DE_2026);
    expect(leerPeriodoDeLaUrl('abc', '5', DICIEMBRE_DE_2026)).toEqual(DICIEMBRE_DE_2026);
  });
});

describe('ConsolidacionPage (HU-M08-01 y 02)', () => {
  let consolidacionApi: jasmine.SpyObj<ConsolidacionApiService>;
  let descarga: jasmine.SpyObj<DescargaService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;

  beforeEach(() => {
    consolidacionApi = jasmine.createSpyObj<ConsolidacionApiService>('ConsolidacionApiService', [
      'obtenerConsolidadoDelMes',
      'exportarConsolidadoEnXlsx',
    ]);
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(of(crearConsolidado()));
    descarga = jasmine.createSpyObj<DescargaService>('DescargaService', ['guardarEnElEquipo']);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', ['mostrarRechazo']);
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: RELOJ, useValue: () => NUEVE_DE_DICIEMBRE_DE_2026 },
        { provide: ConsolidacionApiService, useValue: consolidacionApi },
        { provide: DescargaService, useValue: descarga },
        { provide: NotificacionService, useValue: notificacion },
      ],
    });
  });

  /**
   * Abre la consolidación con el periodo de la URL. Como hace el router, entrega siempre el año y
   * el mes, aunque la URL no los traiga.
   */
  function abrirConsolidacion(periodo: PeriodoDeLaUrl = {}) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ConsolidacionPage);
    fixture.componentRef.setInput('anio', periodo.anio);
    fixture.componentRef.setInput('mes', periodo.mes);
    estabilizar(fixture);
    return { fixture, raiz: fixture.nativeElement as HTMLElement };
  }

  /** Cambia el periodo de la URL con la pantalla abierta, como al elegir otro mes. */
  function cambiarPeriodoDeLaUrl(
    fixture: ReturnType<typeof abrirConsolidacion>['fixture'],
    periodo: PeriodoDeLaUrl,
  ) {
    fixture.componentRef.setInput('anio', periodo.anio);
    fixture.componentRef.setInput('mes', periodo.mes);
    estabilizar(fixture);
  }

  it('sin periodo en la URL consolida el mes en curso en Lima (T05)', () => {
    abrirConsolidacion();

    expect(consolidacionApi.obtenerConsolidadoDelMes).toHaveBeenCalledOnceWith(DICIEMBRE_DE_2026);
  });

  it('el periodo de la URL es el que se consolida', () => {
    abrirConsolidacion({ anio: '2026', mes: '10' });

    expect(consolidacionApi.obtenerConsolidadoDelMes).toHaveBeenCalledOnceWith({ anio: 2026, mes: 10 });
  });

  it('con el router, consolida al entrar y otra vez cuando la URL trae otro mes', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'consolidacion', component: ConsolidacionPage }], withComponentInputBinding()),
      ],
    });
    const navegador = await RouterTestingHarness.create();

    await navegador.navigateByUrl('/consolidacion');
    await navegador.navigateByUrl('/consolidacion?anio=2026&mes=10');

    expect(consolidacionApi.obtenerConsolidadoDelMes.calls.allArgs()).toEqual([
      [DICIEMBRE_DE_2026],
      [{ anio: 2026, mes: 10 }],
    ]);
  });

  it('muestra la tabla, «al corte de hoy», los En proceso con sus códigos y los anulados excluidos (CA01, CA02, CA07, CA09)', () => {
    const { raiz } = abrirConsolidacion();

    expect(raiz.querySelectorAll('[data-prueba="fila-mineral"]').length).toBe(2);
    expect(leerTextoMarcado(raiz, 'al-corte')).toContain('Total al corte de hoy, 04/11/2026');
    expect(leerTextoMarcado(raiz, 'en-proceso')).toContain('pendientes del destare');
    expect(leerTextoMarcado(raiz, 'en-proceso-codigos')).toBe('ING-2026-00005');
    expect(leerTextoMarcado(raiz, 'anulados')).toContain('1 ingreso anulado excluido del total');
  });

  it('varios códigos En proceso se leen separados por comas (CA07)', () => {
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(
      of(crearConsolidado({ en_proceso: { cantidad: 2, codigos: ['ING-2026-00005', 'ING-2026-00007'] } })),
    );

    const { raiz } = abrirConsolidacion();

    expect(leerTextoMarcado(raiz, 'en-proceso-codigos')).toBe('ING-2026-00005, ING-2026-00007');
  });

  it('un mes pasado no dice «al corte» ni avisa En proceso si el servidor no lo hace', () => {
    const { fixture, raiz } = abrirConsolidacion({ anio: '2026', mes: '9' });
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(
      of(
        crearConsolidado({
          mes: 8,
          al_corte: null,
          en_proceso_mensaje: null,
          en_proceso: { cantidad: 0, codigos: [] },
          anulados_excluidos: 0,
        }),
      ),
    );

    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '8' });

    expect(raiz.querySelector('[data-prueba="al-corte"]')).toBeNull();
    expect(raiz.querySelector('[data-prueba="en-proceso"]')).toBeNull();
    expect(leerTextoMarcado(raiz, 'anulados')).toContain('Ningún ingreso anulado');
  });

  it('un mes sin ingresos muestra el mensaje del servidor en lugar de la tabla (CA03)', () => {
    const { fixture, raiz } = abrirConsolidacion();
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(
      of(
        crearConsolidado({
          tipos_mineral: [],
          total_toneladas: '0.00',
          total_ingresos: 0,
          mensaje: 'No hay ingresos registrados para el periodo indicado',
        }),
      ),
    );

    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '5' });

    expect(raiz.querySelector('app-estado-vacio')?.textContent).toContain(
      'No hay ingresos registrados para el periodo indicado',
    );
    expect(raiz.querySelector('[data-prueba="fila-mineral"]')).toBeNull();
  });

  it('un periodo futuro forzado por la URL muestra el rechazo literal del servidor (CA04)', () => {
    const { fixture, raiz } = abrirConsolidacion();
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(
      throwError(() => new ErrorApi(400, 'PERIODO_FUTURO', 'No se puede consolidar un periodo futuro')),
    );

    cambiarPeriodoDeLaUrl(fixture, { anio: '2030', mes: '1' });

    expect(raiz.querySelector('[role=alert]')?.textContent).toContain(
      'No se puede consolidar un periodo futuro',
    );
  });

  it('mientras llega otro mes no muestra el total del mes anterior', () => {
    const { fixture, raiz } = abrirConsolidacion({ anio: '2026', mes: '10' });
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(new Subject<Consolidado>());

    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '9' });

    expect(raiz.querySelector('[data-prueba="fila-mineral"]')).toBeNull();
    expect(raiz.querySelector('mat-progress-bar')).not.toBeNull();
  });

  it('al cambiar de mes rápido muestra el último pedido aunque el anterior responda después (DEF-F003)', () => {
    const { fixture, raiz } = abrirConsolidacion({ anio: '2026', mes: '10' });
    const respuestaDeSetiembre = new Subject<Consolidado>();
    const respuestaDeAgosto = new Subject<Consolidado>();
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValues(respuestaDeSetiembre, respuestaDeAgosto);

    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '9' });
    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '8' });
    respuestaDeAgosto.next(crearConsolidado({ mes: 8, total_ingresos: 8 }));
    respuestaDeSetiembre.next(crearConsolidado({ mes: 9, total_ingresos: 9 }));
    estabilizar(fixture);

    expect(leerTextoMarcado(raiz, 'total-ingresos')).toBe('8');
    expect(respuestaDeSetiembre.observed).toBeFalse();
  });

  it('al cerrar la pantalla cancela el pedido que no respondió (DEF-F003)', () => {
    const { fixture } = abrirConsolidacion({ anio: '2026', mes: '10' });
    const respuestaPendiente = new Subject<Consolidado>();
    consolidacionApi.obtenerConsolidadoDelMes.and.returnValue(respuestaPendiente);
    cambiarPeriodoDeLaUrl(fixture, { anio: '2026', mes: '9' });

    expect(respuestaPendiente.observed).toBeTrue();

    fixture.destroy();

    expect(respuestaPendiente.observed).toBeFalse();
  });

  it('elegir otro periodo lo lleva a la URL, para poder enlazarlo', () => {
    const { fixture } = abrirConsolidacion();
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);

    // Se llama al método que usa el selector al emitir: el selector se prueba en su propio archivo.
    fixture.componentInstance['mostrarPeriodo']({ anio: 2026, mes: 10 });

    expect(navegar).toHaveBeenCalledWith([], { queryParams: { anio: 2026, mes: 10 }, replaceUrl: true });
  });

  it('exporta el periodo elegido y entrega el XLSX con el nombre del servidor (HU-M08-02 CA01)', () => {
    const { raiz } = abrirConsolidacion({ anio: '2026', mes: '10' });
    const archivo = { nombre: 'consolidado_2026_10.xlsx', contenido: new Blob(['x']) };
    consolidacionApi.exportarConsolidadoEnXlsx.and.returnValue(of(archivo));

    raiz.querySelector<HTMLButtonElement>('[data-prueba="exportar"]')?.click();

    expect(consolidacionApi.exportarConsolidadoEnXlsx).toHaveBeenCalledOnceWith({ anio: 2026, mes: 10 });
    expect(descarga.guardarEnElEquipo).toHaveBeenCalledOnceWith(archivo);
  });

  it('mientras exporta, el botón queda deshabilitado para no pedir dos archivos', () => {
    const { fixture, raiz } = abrirConsolidacion();
    const archivoPendiente = new Subject<{ nombre: string; contenido: Blob }>();
    consolidacionApi.exportarConsolidadoEnXlsx.and.returnValue(archivoPendiente);
    const botonExportar = raiz.querySelector<HTMLButtonElement>('[data-prueba="exportar"]');

    botonExportar?.click();
    estabilizar(fixture);
    const deshabilitadoMientrasExporta = botonExportar?.disabled;
    archivoPendiente.next({ nombre: 'consolidado_2026_12.xlsx', contenido: new Blob(['x']) });
    estabilizar(fixture);

    expect(deshabilitadoMientrasExporta).toBeTrue();
    expect(botonExportar?.disabled).toBeFalse();
  });

  it('exportar un mes vacío avisa con el mensaje del servidor, leído del Blob (HU-M08-02 CA02)', () => {
    const { raiz } = abrirConsolidacion();
    const rechazo = new ErrorApi(400, 'SIN_INGRESOS', 'No hay ingresos registrados para el periodo indicado');
    consolidacionApi.exportarConsolidadoEnXlsx.and.returnValue(throwError(() => rechazo));

    raiz.querySelector<HTMLButtonElement>('[data-prueba="exportar"]')?.click();

    expect(notificacion.mostrarRechazo).toHaveBeenCalledOnceWith(rechazo);
    expect(descarga.guardarEnElEquipo).not.toHaveBeenCalled();
  });
});
