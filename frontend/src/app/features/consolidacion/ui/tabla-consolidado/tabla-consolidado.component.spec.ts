import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { estabilizar } from '../../../../testing/estabilizar';
import { crearConsolidado } from '../../../../testing/fabricas';
import { TablaConsolidadoComponent } from './tabla-consolidado.component';

/** El texto de un elemento marcado con `data-prueba`, con los espacios de la plantilla juntados. */
function leerTextoMarcado(raiz: HTMLElement, marca: string): string {
  const elemento = raiz.querySelector(`[data-prueba="${marca}"]`);
  return (elemento?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** El texto de una celda, con los espacios de la plantilla juntados. */
function leerCelda(celda: Element): string {
  return (celda.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Cada fila de un tipo de mineral como una sola frase: sus celdas, separadas por un espacio. */
function leerFilasDeMinerales(raiz: HTMLElement): string[] {
  const frases: string[] = [];
  for (const fila of raiz.querySelectorAll('[data-prueba="fila-mineral"]')) {
    const celdas = [...fila.querySelectorAll('td')].map((celda) => leerCelda(celda));
    frases.push(celdas.join(' ')); // 'MOA Mineral óxido Pingüino 3 49.20 t 58.02 %'
  }
  return frases;
}

describe('TablaConsolidadoComponent (HU-M08-01 CA01)', () => {
  it('una fila por tipo de mineral con ingresos, toneladas y participación, y la fila de total del servidor', () => {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    const fixture = TestBed.createComponent(TablaConsolidadoComponent);
    fixture.componentRef.setInput('consolidado', crearConsolidado());

    estabilizar(fixture);

    const raiz = fixture.nativeElement as HTMLElement;
    expect(leerFilasDeMinerales(raiz)).toEqual([
      'MOA Mineral óxido Pingüino 3 49.20 t 58.02 %',
      'MOB Mineral óxido tipo B 2 35.60 t 41.98 %',
    ]);
    expect(leerTextoMarcado(raiz, 'total-ingresos')).toBe('5');
    expect(leerTextoMarcado(raiz, 'total-toneladas')).toBe('84.80 t');
  });
});
