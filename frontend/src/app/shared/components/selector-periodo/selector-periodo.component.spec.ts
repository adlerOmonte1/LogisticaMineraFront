import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { Periodo } from '@models/consolidacion.model';
import { estabilizar } from '../../../testing/estabilizar';
import { SelectorPeriodoComponent } from './selector-periodo.component';

/** El mes en curso de estas pruebas: el último que deja elegir el selector. */
const NOVIEMBRE_DE_2026: Periodo = { anio: 2026, mes: 11 };

/** Abre el selector en `periodo` y guarda cada periodo que emite al tocarlo. */
function abrirSelectorEn(periodo: Periodo, limite: Periodo | null = NOVIEMBRE_DE_2026) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
  const fixture = TestBed.createComponent(SelectorPeriodoComponent);
  fixture.componentRef.setInput('periodo', periodo);
  fixture.componentRef.setInput('limite', limite);
  estabilizar(fixture);
  const periodosEmitidos: Periodo[] = [];
  fixture.componentInstance.cambio.subscribe((periodoElegido) => periodosEmitidos.push(periodoElegido));
  return { fixture, raiz: fixture.nativeElement as HTMLElement, periodosEmitidos };
}

function buscarBotonMarcado(raiz: HTMLElement, marca: string): HTMLButtonElement | null {
  return raiz.querySelector<HTMLButtonElement>(`[data-prueba="${marca}"]`);
}

describe('SelectorPeriodoComponent (HU-M08-01 CA04)', () => {
  it('en el mes del límite no deja avanzar al mes siguiente', () => {
    const { raiz } = abrirSelectorEn(NOVIEMBRE_DE_2026);

    const botonSiguiente = buscarBotonMarcado(raiz, 'periodo-siguiente');

    expect(botonSiguiente?.disabled).toBeTrue();
  });

  it('antes del límite deja avanzar y retroceder', () => {
    const { raiz, periodosEmitidos } = abrirSelectorEn({ anio: 2026, mes: 9 });

    buscarBotonMarcado(raiz, 'periodo-siguiente')?.click();
    buscarBotonMarcado(raiz, 'periodo-anterior')?.click();

    expect(periodosEmitidos).toEqual([
      { anio: 2026, mes: 10 },
      { anio: 2026, mes: 8 },
    ]);
  });

  it('en el año del límite la lista no ofrece meses futuros; en un año anterior, los doce', () => {
    // Las listas se leen del componente: sus opciones solo se dibujan con la lista abierta.
    const delAnioDelLimite = abrirSelectorEn(NOVIEMBRE_DE_2026).fixture.componentInstance['meses']();
    const deUnAnioAnterior = abrirSelectorEn({ anio: 2025, mes: 3 }).fixture.componentInstance['meses']();

    expect(delAnioDelLimite.map((opcion) => opcion.mes)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(deUnAnioAnterior.length).toBe(12);
  });

  it('la lista de años termina en el del límite', () => {
    const { fixture } = abrirSelectorEn(NOVIEMBRE_DE_2026);

    const anios = fixture.componentInstance['anios']();

    expect(anios[0]).toBe(2026);
    expect(anios).not.toContain(2027);
  });

  it('al pasar al año del límite el mes se recorta para no quedar en el futuro', () => {
    const { fixture, periodosEmitidos } = abrirSelectorEn({ anio: 2025, mes: 12 });

    fixture.componentInstance['elegirAnio'](2026);

    expect(periodosEmitidos).toEqual([NOVIEMBRE_DE_2026]);
  });

  it('sin límite, cualquier mes', () => {
    const { raiz } = abrirSelectorEn({ anio: 2030, mes: 12 }, null);

    const botonSiguiente = buscarBotonMarcado(raiz, 'periodo-siguiente');

    expect(botonSiguiente?.disabled).toBeFalse();
  });
});
