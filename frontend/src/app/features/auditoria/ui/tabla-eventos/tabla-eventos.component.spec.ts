import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { Evento } from '@models/evento.model';
import { estabilizar } from '../../../../testing/estabilizar';
import { crearEvento, crearEventoCorreccion } from '../../../../testing/fabricas';
import { TablaEventosComponent } from './tabla-eventos.component';

/** Dibuja la tabla con estos eventos y guarda los que el usuario pide abrir. */
function mostrarTablaCon(eventos: Evento[]) {
  TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
  const fixture = TestBed.createComponent(TablaEventosComponent);
  fixture.componentRef.setInput('eventos', eventos);
  estabilizar(fixture);
  const eventosAbiertos: Evento[] = [];
  fixture.componentInstance.abrirEvento.subscribe((evento) => eventosAbiertos.push(evento));
  return { raiz: fixture.nativeElement as HTMLElement, eventosAbiertos };
}

/** Los textos de todos los elementos con esta marca `data-prueba`, en orden. */
function leerTextosMarcados(raiz: HTMLElement, marca: string): string[] {
  const elementos = [...raiz.querySelectorAll(`[data-prueba="${marca}"]`)];
  return elementos.map((elemento) => (elemento.textContent ?? '').trim());
}

describe('TablaEventosComponent (HU-M09-03 CA01)', () => {
  it('cada fila dice cuándo, quién, la operación y el registro afectado, en el orden del servidor', () => {
    const { raiz } = mostrarTablaCon([crearEventoCorreccion(), crearEvento()]);

    expect(leerTextosMarcados(raiz, 'fecha')).toEqual(['04/11/2026 09:10', '03/11/2026 16:37']);
    expect(leerTextosMarcados(raiz, 'usuario')).toEqual(['admin.prueba', 'sup.prueba']);
    expect(leerTextosMarcados(raiz, 'operacion')).toEqual(['Corrección']);
    expect(leerTextosMarcados(raiz, 'registro')).toEqual([
      'Ingreso · ING-2026-00331',
      'Ingreso · ING-2026-00331',
    ]);
  });

  it('un intento sin sesión se lee «Sin sesión»', () => {
    const { raiz } = mostrarTablaCon([crearEvento({ usuario: null, accion: 'ACCESO_RECHAZADO' })]);

    expect(leerTextosMarcados(raiz, 'usuario')).toEqual(['Sin sesión']);
  });

  it('el botón de detalle dice qué evento abre y lo entrega a la página', () => {
    const correccion = crearEventoCorreccion();
    const { raiz, eventosAbiertos } = mostrarTablaCon([correccion]);
    const botonDetalle = raiz.querySelector<HTMLButtonElement>('[data-prueba="ver-detalle"]');

    botonDetalle?.click();

    expect(botonDetalle?.getAttribute('aria-label')).toBe('Ver el detalle del evento 902');
    expect(eventosAbiertos).toEqual([correccion]);
  });
});
