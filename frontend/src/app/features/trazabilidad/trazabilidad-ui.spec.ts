import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ErrorApi } from '@models/error-api.model';
import {
  CatalogoRecorrido,
  DisponiblesLote,
  EtapaCatalogo,
  Lote,
  ParteLote,
  PasoRecorrido,
  RutaCatalogo,
  SiguientePaso,
} from '@models/lote.model';
import { estabilizar } from '../../testing/estabilizar';
import { crearLote } from '../../testing/fabricas';
import { construirFlujo, describirEtapas, pasoAnterior, toneladasDeCarga } from './domain/flujo-lote';
import { BigbagsLoteComponent } from './ui/bigbags-lote/bigbags-lote.component';
import { ComposicionLoteComponent } from './ui/composicion-lote/composicion-lote.component';
import { DialogoAsignarComponent } from './ui/dialogo-asignar/dialogo-asignar.component';
import { DialogoBigbagsComponent } from './ui/dialogo-bigbags/dialogo-bigbags.component';
import { DialogoDivisionComponent } from './ui/dialogo-division/dialogo-division.component';
import { DialogoEtapaComponent } from './ui/dialogo-etapa/dialogo-etapa.component';
import { DialogoMineralComponent } from './ui/dialogo-mineral/dialogo-mineral.component';
import { FlujoLoteComponent } from './ui/flujo-lote/flujo-lote.component';

const ETAPAS: EtapaCatalogo[] = [
  { codigo: 'SECADO', nombre: 'Secado', orden: 1 },
  { codigo: 'ZARANDEO', nombre: 'Zarandeo', orden: 2 },
  { codigo: 'MOLIENDA', nombre: 'Molienda', orden: 3 },
  { codigo: 'ENSACADO', nombre: 'Ensacado', orden: 4 },
];

const RUTAS: RutaCatalogo[] = [
  { codigo: 'ZARANDEO_ENSACADO', nombre: 'Zaranda', etapas: ['ZARANDEO', 'ENSACADO'] },
  { codigo: 'MOLIENDA_ENSACADO', nombre: 'Molido', etapas: ['MOLIENDA', 'ENSACADO'] },
];

const CATALOGO: CatalogoRecorrido = { etapas: ETAPAS, rutas: RUTAS, destinos: [] };

function registrado(cambios: Partial<PasoRecorrido> = {}): PasoRecorrido {
  return {
    id: 1,
    etapa: 'SECADO',
    etapa_texto: 'Secado',
    carga: 'Lote prueba',
    parte: null,
    ingreso_tardio: null,
    fecha_hora: '2026-11-03T09:00:00-05:00',
    usuario: 'sup.prueba',
    horas_molienda: null,
    observacion: '',
    ...cambios,
  };
}

function paso(cambios: Partial<SiguientePaso> = {}): SiguientePaso {
  return {
    carga: 'Lote prueba',
    parte: null,
    ingreso: null,
    etapa: 'SECADO',
    elegir_ruta: false,
    ...cambios,
  };
}

function parte(cambios: Partial<ParteLote> = {}): ParteLote {
  return {
    id: 1,
    nombre: 'Parte A',
    fraccion: '1/2',
    ruta: 'ZARANDEO_ENSACADO',
    ruta_texto: 'Zaranda',
    toneladas_aproximadas: '6.60',
    es_estimacion: true,
    ...cambios,
  };
}

function montar<T>(componente: Type<T>, entradas: Record<string, unknown>) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideNoopAnimations()] });
  const fixture = TestBed.createComponent(componente);
  for (const [nombre, valor] of Object.entries(entradas)) {
    fixture.componentRef.setInput(nombre, valor);
  }
  estabilizar(fixture);
  return { fixture, raiz: fixture.nativeElement as HTMLElement };
}

function textos(raiz: HTMLElement, prueba: string): string[] {
  return [...raiz.querySelectorAll(`[data-prueba="${prueba}"]`)].map((e) => e.textContent?.trim() ?? '');
}

describe('construirFlujo (RNF-M06-07)', () => {
  it('el secado común es la «siguiente etapa» solo porque el servidor lo ofrece', () => {
    const flujo = construirFlujo(crearLote(), CATALOGO);
    expect(flujo.secado.estado).toBe('siguiente');
    expect(flujo.secado.siguiente).toEqual(crearLote().siguientes[0]);
    expect(construirFlujo(crearLote({ siguientes: [] }), CATALOGO).secado.estado).toBe('pendiente');
  });

  it('con el lote abierto las etapas esperan el inicio del recorrido', () => {
    const flujo = construirFlujo(crearLote({ estado: 'ABIERTO', siguientes: [] }), CATALOGO);
    expect(flujo.secado.estado).toBe('espera');
  });

  it('sin ruta, la línea queda «por definir» y toma el «elegir ruta» del servidor (HU-M06-02 CA02)', () => {
    const elegir = paso({ etapa: null, elegir_ruta: true });
    const flujo = construirFlujo(crearLote({ recorrido: [registrado()], siguientes: [elegir] }), CATALOGO);
    expect(flujo.secado.estado).toBe('hecha');
    expect(flujo.lineas.length).toBe(1);
    expect(flujo.lineas[0].ruta).toBeNull();
    expect(flujo.lineas[0].elegirRuta).toBe(elegir);
    expect(flujo.sueltos).toEqual([]);
  });

  it('cada parte lleva las etapas de su ruta, hechas, siguiente o pendientes (HU-M06-04 CA08)', () => {
    const zarandeo = paso({ carga: 'Parte A', parte: 1, etapa: 'ZARANDEO' });
    const flujo = construirFlujo(
      crearLote({
        partes: [
          parte(),
          parte({ id: 2, nombre: 'Parte B', ruta: 'MOLIENDA_ENSACADO', ruta_texto: 'Molido' }),
        ],
        recorrido: [
          registrado(),
          registrado({ id: 2, etapa: 'MOLIENDA', etapa_texto: 'Molienda', parte: 2, horas_molienda: '4.00' }),
        ],
        siguientes: [zarandeo, paso({ carga: 'Parte B', parte: 2, etapa: 'ENSACADO' })],
      }),
      CATALOGO,
    );
    expect(flujo.dividido).toBeTrue();
    expect(flujo.lineas.map((l) => l.etapas.map((e) => `${e.codigo}:${e.estado}`))).toEqual([
      ['ZARANDEO:siguiente', 'ENSACADO:pendiente'],
      ['MOLIENDA:hecha', 'ENSACADO:siguiente'],
    ]);
    expect(flujo.lineas[0].estimacion).toBeTrue();
    expect(flujo.lineas[0].rutaDescripcion).toBe('Zarandeo y ensacado');
    expect(flujo.lineas[0].etapas[0].siguiente).toBe(zarandeo);
    expect(flujo.avance).toEqual({ hechas: 2, total: 5 });
  });

  it('un tardío con secado propio va aparte, con su secado y sus porciones', () => {
    const base = crearLote();
    const lote = crearLote({
      ruta: 'ZARANDEO_ENSACADO',
      composicion: [
        {
          ...base.composicion[0],
          ingresos: [
            ...base.composicion[0].ingresos,
            {
              ...base.composicion[0].ingresos[0],
              id: 400,
              codigo: 'ING-400',
              tardio: true,
              secado_propio: true,
            },
          ],
        },
      ],
      recorrido: [registrado(), registrado({ id: 3, ingreso_tardio: 400, carga: 'ING-400' })],
      siguientes: [paso({ carga: 'ING-400', ingreso: 400, etapa: 'ZARANDEO' })],
    });
    const flujo = construirFlujo(lote, CATALOGO);
    expect(flujo.tardios.length).toBe(1);
    expect(flujo.tardios[0].secado.estado).toBe('hecha');
    expect(flujo.tardios[0].estado).toBe('en-proceso');
    expect(flujo.tardios[0].porciones[0].etapas.map((e) => e.estado)).toEqual(['siguiente', 'pendiente']);
    expect(flujo.sueltos).toEqual([]);
  });

  it('una parte espera el secado común aunque el servidor ya ofrezca su primera etapa', () => {
    const molienda = paso({ carga: 'Parte A', parte: 1, etapa: 'ZARANDEO' });
    const flujo = construirFlujo(crearLote({ partes: [parte()], siguientes: [paso(), molienda] }), CATALOGO);
    expect(flujo.secado.estado).toBe('siguiente');
    expect(flujo.lineas[0].etapas[0].estado).toBe('pendiente');
    expect(flujo.lineas[0].etapas[0].siguiente).toBeNull();
    expect(flujo.sueltos).toEqual([]);
    expect(flujo.lineas[0].detalle).toBe('Zarandeo y ensacado, 1/2 del lote, ≈ 6.60 t');
  });

  it('lo que no encaja en ninguna tarjeta queda en `sueltos` para poder registrarlo igual', () => {
    const raro = paso({ carga: 'Otra', parte: 99, etapa: 'ZARANDEO' });
    expect(construirFlujo(crearLote({ siguientes: [raro] }), CATALOGO).sueltos).toEqual([raro]);
  });

  it('la etapa anterior y las toneladas de la carga salen de lo que dio el servidor', () => {
    const lote = crearLote({
      partes: [parte()],
      recorrido: [registrado()],
    });
    const siguiente = paso({ carga: 'Parte A', parte: 1, etapa: 'ZARANDEO' });
    expect(pasoAnterior(lote, siguiente)?.etapa).toBe('SECADO');
    expect(toneladasDeCarga(lote, siguiente)).toBe('6.60');
    expect(toneladasDeCarga(lote, paso())).toBe('13.20');
  });

  it('describe las etapas de una ruta en castellano', () => {
    expect(describirEtapas(['Zarandeo', 'Molienda', 'Ensacado'])).toBe('Zarandeo, molienda y ensacado');
    expect(describirEtapas(['Molienda', 'Ensacado'])).toBe('Molienda y ensacado');
  });
});

describe('FlujoLoteComponent (HU-M06-02)', () => {
  it('dibuja una tarjeta por etapa con su estado en texto', () => {
    const { raiz } = montar(FlujoLoteComponent, {
      flujo: construirFlujo(crearLote({ ruta: 'ZARANDEO_ENSACADO' }), CATALOGO),
    });
    expect(textos(raiz, 'etapa-nombre')).toEqual(['Secado', 'Zarandeo', 'Ensacado']);
    expect(textos(raiz, 'etapa-estado')).toEqual(['Siguiente etapa', 'Pendiente', 'Pendiente']);
  });

  it('el botón de registrar aparece solo en la tarjeta que ofrece el servidor y emite su carga', () => {
    const { fixture, raiz } = montar(FlujoLoteComponent, { flujo: construirFlujo(crearLote(), CATALOGO) });
    const emitidos: SiguientePaso[] = [];
    fixture.componentInstance.registrar.subscribe((p) => emitidos.push(p));
    const botones = raiz.querySelectorAll<HTMLButtonElement>('[data-prueba="siguiente"]');
    expect(botones.length).toBe(1);
    expect(botones[0].textContent?.trim()).toBe('Registrar secado');
    botones[0].click();
    expect(emitidos).toEqual([crearLote().siguientes[0]]);
  });

  it('sin registrable no ofrece ningún botón', () => {
    const { raiz } = montar(FlujoLoteComponent, {
      flujo: construirFlujo(crearLote(), CATALOGO),
      registrable: false,
    });
    expect(raiz.querySelector('[data-prueba="siguiente"]')).toBeNull();
  });

  it('tras el secado, la ruta por definir ofrece «Registrar siguiente paso» (CA02)', () => {
    const { raiz } = montar(FlujoLoteComponent, {
      flujo: construirFlujo(
        crearLote({ recorrido: [registrado()], siguientes: [paso({ etapa: null, elegir_ruta: true })] }),
        CATALOGO,
      ),
    });
    expect(raiz.querySelector('[data-prueba="ruta-por-definir"]')).not.toBeNull();
    expect(textos(raiz, 'siguiente')).toEqual(['Registrar siguiente paso']);
  });

  it('muestra quién registró cada etapa, cuándo y las horas de molienda', () => {
    const { raiz } = montar(FlujoLoteComponent, {
      flujo: construirFlujo(
        crearLote({
          ruta: 'MOLIENDA_ENSACADO',
          recorrido: [
            registrado(),
            registrado({ id: 2, etapa: 'MOLIENDA', etapa_texto: 'Molienda', horas_molienda: '4.00' }),
          ],
          siguientes: [],
        }),
        CATALOGO,
      ),
    });
    expect(textos(raiz, 'etapa-usuario')).toEqual(['sup.prueba', 'sup.prueba']);
    expect(textos(raiz, 'horas')[0]).toContain('4.00 h');
  });

  it('las toneladas de una parte se señalan como estimación (HU-M06-04 CA08)', () => {
    const { raiz } = montar(FlujoLoteComponent, {
      flujo: construirFlujo(crearLote({ partes: [parte(), parte({ id: 2, nombre: 'Parte B' })] }), CATALOGO),
    });
    expect(textos(raiz, 'linea-nombre')).toEqual(['Parte A', 'Parte B']);
    const detalle = textos(raiz, 'linea-detalle')[0];
    expect(detalle).toContain('1/2 del lote');
    expect(detalle).toContain('≈');
    expect(detalle).toContain('(estimación)');
  });

  it('«Asociar bigbags» aparece tras el ensacado y solo si se puede (CA13)', () => {
    const lote = crearLote({
      ruta: 'ZARANDEO_ENSACADO',
      recorrido: [
        registrado(),
        registrado({ id: 2, etapa: 'ZARANDEO', etapa_texto: 'Zarandeo' }),
        registrado({ id: 3, etapa: 'ENSACADO', etapa_texto: 'Ensacado' }),
      ],
      siguientes: [],
    });
    const sinPermiso = montar(FlujoLoteComponent, { flujo: construirFlujo(lote, CATALOGO) });
    expect(sinPermiso.raiz.querySelector('[data-prueba="ensacado"]')).not.toBeNull();
    expect(sinPermiso.raiz.querySelector('[data-prueba="asociar-bigbags"]')).toBeNull();
    const conPermiso = montar(FlujoLoteComponent, {
      flujo: construirFlujo(lote, CATALOGO),
      puedeAsociar: true,
    });
    const emitidos: (number | null)[] = [];
    conPermiso.fixture.componentInstance.asociarBigbags.subscribe((p) => emitidos.push(p));
    conPermiso.raiz.querySelector<HTMLButtonElement>('[data-prueba="asociar-bigbags"]')?.click();
    expect(emitidos).toEqual([null]);
  });
});

describe('ComposicionLoteComponent (HU-M06-01 CA04, CA12, CA13, CA16, CA17, CA21)', () => {
  const composicion = (): Lote['composicion'] => [
    {
      ...crearLote().composicion[0],
      ingresos: [
        { ...crearLote().composicion[0].ingresos[0], id: 1, codigo: 'ING-A' },
        { ...crearLote().composicion[0].ingresos[0], id: 2, codigo: 'ING-B', tardio: true },
        {
          ...crearLote().composicion[0].ingresos[0],
          id: 3,
          codigo: 'ING-C',
          tardio: true,
          secado_propio: true,
        },
      ],
      cantidad: 3,
      toneladas: '39.60',
    },
    {
      tipo_mineral: { id: 2, codigo: 'PB', nombre: 'Plomo' },
      otro_mineral: true,
      autorizacion: 'Autoriza el gerente',
      ingresos: [],
      cantidad: 0,
      toneladas: '0.00',
    },
  ];
  const total = { ingresos: 3, toneladas: '39.60' };

  it('señala con texto los tardíos, el secado propio y el «Otro mineral» con su autorización', () => {
    const { raiz } = montar(ComposicionLoteComponent, { composicion: composicion(), total });
    const cuerpo = raiz.textContent ?? '';
    expect(cuerpo).toContain('Tardío');
    expect(cuerpo).toContain('Tardío · secado propio');
    expect(cuerpo).toContain('Otro mineral');
    expect(textos(raiz, 'autorizacion')).toEqual(['Autorización: Autoriza el gerente']);
  });

  it('cada código lleva al detalle del ingreso en Consulta', () => {
    const { raiz } = montar(ComposicionLoteComponent, { composicion: composicion(), total });
    expect(raiz.querySelector('[data-prueba="codigo"]')?.getAttribute('href')).toBe('/consulta/ingresos/1');
  });

  it('muestra el total de ingresos y toneladas, y el de cada mineral', () => {
    const { raiz } = montar(ComposicionLoteComponent, { composicion: composicion(), total });
    expect(textos(raiz, 'total')[0]).toContain('3 ingresos registrados');
    expect(textos(raiz, 'total')[0]).toContain('39.60 t');
    expect(textos(raiz, 'resumen-mineral')[0]).toContain('3 ingresos');
  });

  it('un mineral agregado sin ingresos aparece con su grupo vacío (CA17)', () => {
    const { raiz } = montar(ComposicionLoteComponent, { composicion: composicion(), total });
    expect(raiz.querySelectorAll('[data-prueba="grupo-mineral"]').length).toBe(2);
    expect(textos(raiz, 'grupo-vacio')).toEqual(['Sin ingresos de este mineral todavía.']);
  });

  it('solo ofrece retirar y quitar cuando es editable, y emite lo elegido', () => {
    const lectura = montar(ComposicionLoteComponent, { composicion: composicion(), total });
    expect(lectura.raiz.querySelector('[data-prueba="retirar"]')).toBeNull();
    expect(lectura.raiz.querySelector('[data-prueba="quitar-mineral"]')).toBeNull();

    const { fixture, raiz } = montar(ComposicionLoteComponent, {
      composicion: composicion(),
      total,
      editable: true,
    });
    const retirados: number[] = [];
    const quitados: number[] = [];
    fixture.componentInstance.retirar.subscribe((i) => retirados.push(i.id));
    fixture.componentInstance.quitarMineral.subscribe((g) => quitados.push(g.tipo_mineral.id));
    raiz.querySelector<HTMLButtonElement>('[data-prueba="retirar"]')?.click();
    raiz.querySelectorAll<HTMLButtonElement>('[data-prueba="quitar-mineral"]')[1].click();
    expect(retirados).toEqual([1]);
    expect(quitados).toEqual([2]);
  });
});

describe('BigbagsLoteComponent (HU-M06-02 CA11)', () => {
  const bigbags = [
    {
      id: 1,
      parte: null,
      cantidad: 9,
      peso_aproximado_tn: '1.47',
      recalculado: false,
      es_estimacion: true,
      fecha_hora: '2026-11-03T10:00:00-05:00',
    },
    {
      id: 2,
      parte: null,
      cantidad: 1,
      peso_aproximado_tn: '0.50',
      recalculado: true,
      es_estimacion: true,
      fecha_hora: '2026-11-03T11:00:00-05:00',
    },
  ];

  it('el peso de cada bigbag es una estimación y se dice cómo se calculó', () => {
    const { raiz } = montar(BigbagsLoteComponent, { bigbags, nombreLote: 'Lote prueba' });
    expect(textos(raiz, 'peso-bigbag')[0]).toBe('≈ 1.47 t');
    expect(textos(raiz, 'bigbags')[0]).toContain('Calculado por el sistema');
    expect(textos(raiz, 'bigbags')[1]).toContain('Recalculado');
    expect(textos(raiz, 'total-bigbags')).toEqual(['10 en total']);
    expect(raiz.textContent).toContain('estimaciones');
  });
});

describe('diálogos de envío', () => {
  function abrir<T, D>(componente: Type<T>, datos: D) {
    const cierre = jasmine.createSpy('close');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: datos },
        { provide: MatDialogRef, useValue: { close: cierre } },
      ],
    });
    const fixture = TestBed.createComponent(componente);
    estabilizar(fixture);
    const raiz = fixture.nativeElement as HTMLElement;
    const escribir = (prueba: string, valor: string): void => {
      const entrada = raiz.querySelector<HTMLInputElement>(`[data-prueba="${prueba}"]`);
      if (!entrada) {
        throw new Error(`No existe ${prueba}`);
      }
      entrada.value = valor;
      entrada.dispatchEvent(new Event('input'));
    };
    const enviar = (): void => {
      raiz.querySelector<HTMLButtonElement>('[data-prueba="enviar"]')?.click();
      estabilizar(fixture);
    };
    return { fixture, raiz, cierre, escribir, enviar };
  }

  function datosEtapa(siguiente: SiguientePaso, partes: ParteLote[] = []) {
    const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
    return {
      guardar,
      datos: { titulo: 'Registrar', siguiente, nombreEtapa: 'Secado', rutas: RUTAS, partes, guardar },
    };
  }

  describe('DialogoEtapaComponent', () => {
    it('el secado solo pide la fecha, que viene en «ahora» (RNF-M06-06)', () => {
      const { datos, guardar } = datosEtapa(paso());
      const { raiz, escribir, enviar, cierre } = abrir(DialogoEtapaComponent, datos);
      expect(raiz.querySelector<HTMLInputElement>('[data-prueba="fecha-hora"]')?.value).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
      );
      for (const campo of ['ruta', 'horas', 'bigbags', 'reparto']) {
        expect(raiz.querySelector(`[data-prueba="${campo}"]`))
          .withContext(campo)
          .toBeNull();
      }
      escribir('observacion', ' Lluvia ');
      enviar();
      const valor = guardar.calls.mostRecent().args[0];
      // La fecha propuesta no se envía: la pone el servidor y no puede quedar antes del paso previo.
      expect(valor.fecha_hora).toBeNull();
      expect(valor.observacion).toBe('Lluvia');
      expect(valor.ruta).toBeNull();
      expect(valor.bigbags).toBeNull();
      expect(cierre).toHaveBeenCalledTimes(1);
    });

    it('si el usuario cambia la fecha, esa fecha viaja con el desfase de Lima', () => {
      const { datos, guardar } = datosEtapa(paso());
      const { escribir, enviar } = abrir(DialogoEtapaComponent, datos);
      escribir('fecha-hora', '2026-11-03T10:30');
      enviar();
      expect(guardar.calls.mostRecent().args[0].fecha_hora).toBe('2026-11-03T10:30:00-05:00');
    });

    it('tras el secado pide la ruta y la envía (CA02)', () => {
      const { datos, guardar } = datosEtapa(paso({ etapa: null, elegir_ruta: true }));
      const { fixture, raiz, enviar } = abrir(DialogoEtapaComponent, datos);
      expect(raiz.querySelector('[data-prueba="ruta"]')).not.toBeNull();
      fixture.componentInstance['formulario'].patchValue({ ruta: 'MOLIENDA_ENSACADO' });
      enviar();
      expect(guardar.calls.mostRecent().args[0].ruta).toBe('MOLIENDA_ENSACADO');
    });

    it('la molienda pide las horas y acepta la coma del teclado (CA10)', () => {
      const { datos, guardar } = datosEtapa(paso({ etapa: 'MOLIENDA' }));
      const { raiz, escribir, enviar } = abrir(DialogoEtapaComponent, datos);
      expect(raiz.querySelector('[data-prueba="ruta"]')).toBeNull();
      escribir('horas', '4,5');
      enviar();
      expect(guardar.calls.mostRecent().args[0].horas_molienda).toBe('4.5');
    });

    it('el ensacado ofrece los bigbags, opcionales, con «Recalcular» a la vista (CA11, CA12)', () => {
      const { datos, guardar } = datosEtapa(paso({ etapa: 'ENSACADO' }));
      const sin = abrir(DialogoEtapaComponent, datos);
      expect(sin.raiz.querySelector('[data-prueba="recalcular"]')).not.toBeNull();
      sin.enviar();
      expect(guardar.calls.mostRecent().args[0].bigbags).toBeNull();

      // Sin «Recalcular», el peso lo calcula el servidor: no se envía.
      const con = abrir(DialogoEtapaComponent, datos);
      con.escribir('bigbags', '9');
      con.enviar();
      expect(guardar.calls.mostRecent().args[0].bigbags).toEqual({
        cantidad: 9,
        recalcular: false,
        peso_aproximado_tn: null,
      });

      const recalculado = abrir(DialogoEtapaComponent, datos);
      recalculado.raiz.querySelector<HTMLInputElement>('[data-prueba="recalcular"] input')?.click();
      recalculado.escribir('bigbags', '9');
      recalculado.escribir('peso', '1,5');
      recalculado.enviar();
      expect(guardar.calls.mostRecent().args[0].bigbags).toEqual({
        cantidad: 9,
        recalcular: true,
        peso_aproximado_tn: '1.5',
      });
    });

    it('mientras se escribe la cantidad, muestra el peso que calculará el sistema', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      const { fixture, raiz, escribir } = abrir(DialogoEtapaComponent, {
        titulo: 'Registrar ensacado',
        siguiente: paso({ etapa: 'ENSACADO' }),
        nombreEtapa: 'Ensacado',
        rutas: RUTAS,
        partes: [],
        toneladas: '13.20',
        ensacadoPrevio: 0,
        guardar,
      });
      escribir('bigbags', '6');
      estabilizar(fixture);
      expect(textos(raiz, 'cuenta-bigbags')[0]).toContain('2.20 t');
    });

    it('dice la carga, sus toneladas y la etapa anterior', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      const { raiz } = abrir(DialogoEtapaComponent, {
        titulo: 'Registrar zarandeo',
        siguiente: paso({ carga: 'Parte A', parte: 1, etapa: 'ZARANDEO' }),
        nombreEtapa: 'Zarandeo',
        rutas: RUTAS,
        partes: [],
        toneladas: '6.60',
        anterior: registrado(),
        guardar,
      });
      expect(textos(raiz, 'carga')[0]).toBe('Parte A, 6.60 t. Etapa anterior: Secado, 03/11/2026 09:00.');
    });

    it('si la ruta elegida empieza moliendo, pide las horas de molienda', () => {
      const { datos } = datosEtapa(paso({ etapa: null, elegir_ruta: true }));
      const { fixture, raiz } = abrir(DialogoEtapaComponent, datos);
      expect(raiz.querySelector('[data-prueba="horas"]')).toBeNull();
      raiz.querySelector<HTMLInputElement>('[data-prueba="ruta-MOLIENDA_ENSACADO"]')?.click();
      estabilizar(fixture);
      expect(raiz.querySelector('[data-prueba="horas"]')).not.toBeNull();
    });

    it('el secado propio de un tardío propone el reparto de las partes y lo envía (CA14, HU-M06-04 CA09)', () => {
      const partes = [parte(), parte({ id: 2, nombre: 'Parte B', fraccion: '1/2' })];
      const { datos, guardar } = datosEtapa(paso({ ingreso: 331, etapa: 'SECADO' }), partes);
      const { raiz, enviar } = abrir(DialogoEtapaComponent, datos);
      const reparto = [...raiz.querySelectorAll<HTMLInputElement>('[data-prueba="reparto"]')].map(
        (i) => i.value,
      );
      expect(reparto).toEqual(['1/2', '1/2']);
      expect(textos(raiz, 'suma')[0]).toContain('1 de 1');
      enviar();
      expect(guardar.calls.mostRecent().args[0].fracciones).toEqual([
        { parte: 1, fraccion: '1/2' },
        { parte: 2, fraccion: '1/2' },
      ]);
    });

    it('un rechazo del servidor se muestra literal y el diálogo no se cierra', () => {
      const { datos, guardar } = datosEtapa(paso());
      guardar.and.returnValue(
        throwError(() => new ErrorApi(400, 'ERROR_DE_VALIDACION', 'La etapa ya fue registrada')),
      );
      const { raiz, enviar, cierre } = abrir(DialogoEtapaComponent, datos);
      enviar();
      expect(raiz.querySelector('[role=alert]')?.textContent).toContain('La etapa ya fue registrada');
      expect(cierre).not.toHaveBeenCalled();
    });
  });

  describe('DialogoDivisionComponent (HU-M06-04)', () => {
    function dividir() {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      return { guardar, ...abrir(DialogoDivisionComponent, { titulo: 'Dividir', rutas: RUTAS, guardar }) };
    }

    it('con el nombre del lote propone dos mitades, molido y zaranda, con su estimación', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      const { raiz } = abrir(DialogoDivisionComponent, {
        titulo: 'Dividir',
        rutas: RUTAS,
        nombreLote: 'Lote X',
        toneladas: '10.00',
        guardar,
      });
      const nombres = [...raiz.querySelectorAll<HTMLInputElement>('[data-prueba="nombre"]')].map(
        (i) => i.value,
      );
      expect(nombres).toEqual(['Lote X Molido', 'Lote X Zaranda']);
      expect(textos(raiz, 'estimada')).toEqual(['≈ 5.00 t', '≈ 5.00 t']);
      expect(textos(raiz, 'suma')[0]).toContain('1 de 1');
    });

    it('empieza con dos partes y no deja quitar por debajo de dos (CA05)', () => {
      const { raiz } = dividir();
      expect(raiz.querySelectorAll('[data-prueba="parte"]').length).toBe(2);
      expect(raiz.querySelector('[data-prueba="quitar-parte"]')).toBeNull();
    });

    it('no deja agregar la séptima parte (CA05)', () => {
      const { fixture, raiz } = dividir();
      const agregar = raiz.querySelector<HTMLButtonElement>('[data-prueba="agregar-parte"]');
      for (let i = 0; i < 6; i++) {
        agregar?.click();
        estabilizar(fixture);
      }
      expect(raiz.querySelectorAll('[data-prueba="parte"]').length).toBe(6);
      expect(agregar?.disabled).toBeTrue();
    });

    it('muestra la suma y cuánto falta antes de enviar, y no bloquea el envío (CA04)', () => {
      const { fixture, raiz, guardar, enviar } = dividir();
      const campos = raiz.querySelectorAll<HTMLInputElement>('[data-prueba="fraccion"]');
      campos[0].value = '0.5';
      campos[0].dispatchEvent(new Event('input'));
      campos[1].value = '0.4';
      campos[1].dispatchEvent(new Event('input'));
      estabilizar(fixture);
      expect(textos(raiz, 'suma')[0]).toContain('0.9 de 1');
      expect(textos(raiz, 'suma')[0]).toContain('faltan 0.1');

      enviar();
      expect(guardar).toHaveBeenCalledTimes(1);
    });

    it('cuando cierra la unidad no avisa de nada', () => {
      const { fixture, raiz } = dividir();
      const campos = raiz.querySelectorAll<HTMLInputElement>('[data-prueba="fraccion"]');
      campos[0].value = '1/2';
      campos[0].dispatchEvent(new Event('input'));
      campos[1].value = '1/2';
      campos[1].dispatchEvent(new Event('input'));
      estabilizar(fixture);
      expect(textos(raiz, 'suma')[0]).toContain('1 de 1');
      expect(textos(raiz, 'suma')[0]).not.toContain('faltan');
    });

    it('envía las partes con sus textos tal como se escribieron, sin espacios', () => {
      const { fixture, raiz, guardar, enviar } = dividir();
      const nombres = raiz.querySelectorAll<HTMLInputElement>('[data-prueba="nombre"]');
      nombres[0].value = ' A ';
      nombres[0].dispatchEvent(new Event('input'));
      const fracciones = raiz.querySelectorAll<HTMLInputElement>('[data-prueba="fraccion"]');
      fracciones[0].value = '1/3';
      fracciones[0].dispatchEvent(new Event('input'));
      fixture.componentInstance['partes'].at(0).patchValue({ ruta: 'ZARANDEO_ENSACADO' });
      enviar();
      expect(guardar.calls.mostRecent().args[0][0]).toEqual({
        nombre: 'A',
        fraccion: '1/3',
        ruta: 'ZARANDEO_ENSACADO',
      });
    });
  });

  describe('DialogoAsignarComponent (HU-M06-01 CA05, CA20)', () => {
    const disponibles: DisponiblesLote = {
      ingresos: [
        {
          id: 1,
          codigo: 'ING-1',
          placa: 'ABC-123',
          fecha_hora_pesaje: '2026-11-01T10:00:00-05:00',
          peso_neto_tn: '10.00',
          lote_actual: null,
        },
        {
          id: 2,
          codigo: 'ING-2',
          placa: 'DEF-456',
          fecha_hora_pesaje: '2026-11-01T11:00:00-05:00',
          peso_neto_tn: '11.00',
          lote_actual: 'LOT-2026-0007',
        },
      ],
      otros_minerales: [
        {
          tipo_mineral: { id: 2, codigo: 'PB', nombre: 'Plomo' },
          ingresos: [
            {
              id: 9,
              codigo: 'ING-9',
              placa: 'XYZ-987',
              fecha_hora_pesaje: '2026-11-01T12:00:00-05:00',
              peso_neto_tn: '9.00',
              lote_actual: null,
            },
          ],
        },
      ],
    };

    function asignar() {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      return { guardar, ...abrir(DialogoAsignarComponent, { titulo: 'Asignar', disponibles, guardar }) };
    }

    const marcar = (raiz: HTMLElement, id: number): void =>
      raiz.querySelector<HTMLInputElement>(`[data-prueba="ingreso-${id}"] input`)?.click();

    const verOtros = (fixture: { detectChanges(): void }, raiz: HTMLElement): void => {
      raiz.querySelector<HTMLButtonElement>('[data-prueba="ver-otros"]')?.click();
      estabilizar(fixture as never);
    };

    it('cada ingreso se reconoce por su placa, la fecha y la hora del pesaje y su peso', () => {
      const { raiz } = asignar();
      expect(textos(raiz, 'placa')).toEqual(['ABC-123', 'DEF-456']);
      const fila = raiz.querySelector('[data-prueba="ingreso-1"]')?.textContent?.replace(/\s+/g, ' ');
      expect(fila).toContain('01/11/2026 · 10:00');
      expect(fila).toContain('10.00 t');
      expect(fila).toContain('ING-1');
    });

    it('los de otro mineral se muestran al pedirlos, agrupados, y dice dónde está cada uno (CA05, CA08)', () => {
      const { fixture, raiz } = asignar();
      expect(raiz.textContent).not.toContain('Plomo');
      expect(textos(raiz, 'ver-otros')[0]).toContain('Agregar de otro tipo de mineral (1)');
      verOtros(fixture, raiz);
      expect(textos(raiz, 'otros-minerales')).toEqual(['Agregar de otro tipo de mineral']);
      expect(raiz.textContent).toContain('Plomo');
      expect(textos(raiz, 'lote-actual')).toEqual(['Ahora en LOT-2026-0007: se trasladará']);
    });

    it('dice cuántos se eligieron y cuánto suman', () => {
      const { fixture, raiz } = asignar();
      marcar(raiz, 1);
      marcar(raiz, 2);
      estabilizar(fixture);
      expect(textos(raiz, 'seleccion')[0].replace(/\s+/g, ' ')).toBe('2 elegidos · 21.00 t');
    });

    it('el campo de autorización aparece solo al elegir uno de otro mineral, antes de enviar (CA20)', () => {
      const { fixture, raiz } = asignar();
      verOtros(fixture, raiz);
      marcar(raiz, 1);
      estabilizar(fixture);
      expect(raiz.querySelector('[data-prueba="autorizacion"]')).toBeNull();
      marcar(raiz, 9);
      estabilizar(fixture);
      expect(raiz.querySelector('[data-prueba="autorizacion"]')).not.toBeNull();
      marcar(raiz, 9);
      estabilizar(fixture);
      expect(raiz.querySelector('[data-prueba="autorizacion"]')).toBeNull();
    });

    it('envía los ingresos elegidos y la autorización solo cuando corresponde', () => {
      const { fixture, raiz, guardar, escribir, enviar } = asignar();
      verOtros(fixture, raiz);
      marcar(raiz, 1);
      marcar(raiz, 9);
      estabilizar(fixture);
      escribir('autorizacion', ' Autoriza el gerente ');
      enviar();
      expect(guardar.calls.mostRecent().args[0]).toEqual({
        ingresos: [1, 9],
        autorizacion: 'Autoriza el gerente',
      });
    });

    it('sin selección envía la lista vacía: el mensaje es del servidor (CA14)', () => {
      const { guardar, enviar } = asignar();
      enviar();
      expect(guardar.calls.mostRecent().args[0]).toEqual({ ingresos: [], autorizacion: '' });
    });

    it('sin nada disponible lo dice', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of(crearLote()));
      const { raiz } = abrir(DialogoAsignarComponent, {
        titulo: 'Asignar',
        disponibles: { ingresos: [], otros_minerales: [] },
        guardar,
      });
      expect(raiz.querySelector('[data-prueba="sin-disponibles"]')).not.toBeNull();
    });
  });

  describe('DialogoBigbagsComponent', () => {
    it('con «Recalcular» normaliza el peso con coma y envía la cantidad como número', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of({}));
      const { raiz, escribir, enviar } = abrir(DialogoBigbagsComponent, {
        titulo: 'Bigbags',
        partes: [],
        guardar,
      });
      raiz.querySelector<HTMLInputElement>('[data-prueba="recalcular"] input')?.click();
      escribir('bigbags', '12');
      escribir('peso', '1,45');
      enviar();
      expect(guardar.calls.mostRecent().args[0]).toEqual({
        parte: null,
        cantidad: 12,
        recalcular: true,
        peso_aproximado_tn: '1.45',
      });
    });

    it('abierto desde una parte, la envía sin preguntarla', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of({}));
      const { raiz, escribir, enviar } = abrir(DialogoBigbagsComponent, {
        titulo: 'B',
        partes: [parte()],
        parte: 1,
        guardar,
      });
      expect(raiz.querySelector('[data-prueba="parte"]')).toBeNull();
      escribir('bigbags', '3');
      enviar();
      expect(guardar.calls.mostRecent().args[0]).toEqual({
        parte: 1,
        cantidad: 3,
        recalcular: false,
        peso_aproximado_tn: null,
      });
    });

    it('pide la parte solo si el lote está dividido', () => {
      const guardar = jasmine.createSpy('guardar').and.returnValue(of({}));
      expect(
        abrir(DialogoBigbagsComponent, { titulo: 'B', partes: [], guardar }).raiz.querySelector(
          '[data-prueba="parte"]',
        ),
      ).toBeNull();
      expect(
        abrir(DialogoBigbagsComponent, { titulo: 'B', partes: [parte()], guardar }).raiz.querySelector(
          '[data-prueba="parte"]',
        ),
      ).not.toBeNull();
    });
  });

  describe('DialogoMineralComponent (HU-M06-01 CA17, CA18)', () => {
    it('envía el mineral elegido; uno repetido lo rechaza el servidor con su mensaje', () => {
      const guardar = jasmine
        .createSpy('guardar')
        .and.returnValue(throwError(() => new ErrorApi(400, 'ERROR', 'El mineral ya está en el lote')));
      const { fixture, raiz, enviar } = abrir(DialogoMineralComponent, {
        titulo: 'Agregar',
        minerales: [{ id: 2, codigo: 'PB', nombre: 'Plomo', unidad_medida: 'TONELADA', activo: true }],
        guardar,
      });
      fixture.componentInstance['formulario'].patchValue({ tipo: 2 });
      enviar();
      expect(guardar).toHaveBeenCalledWith(2);
      expect(raiz.querySelector('[role=alert]')?.textContent).toContain('El mineral ya está en el lote');
    });
  });
});
