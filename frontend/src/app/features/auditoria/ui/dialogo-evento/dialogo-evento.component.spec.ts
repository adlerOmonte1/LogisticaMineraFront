import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';

import { Evento } from '@models/evento.model';
import { estabilizar } from '../../../../testing/estabilizar';
import { crearEvento, crearEventoCorreccion } from '../../../../testing/fabricas';
import { DialogoEventoComponent } from './dialogo-evento.component';

/** Abre el diálogo con este evento, como lo hace la página al tocar «Detalle». */
function abrirDialogoCon(evento: Evento): HTMLElement {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideNoopAnimations(),
      { provide: MAT_DIALOG_DATA, useValue: evento },
      { provide: MatDialogRef, useValue: { close: () => undefined } },
    ],
  });
  const fixture = TestBed.createComponent(DialogoEventoComponent);
  estabilizar(fixture);
  return fixture.nativeElement as HTMLElement;
}

function leerTextoMarcado(raiz: HTMLElement, marca: string): string {
  return (raiz.querySelector(`[data-prueba="${marca}"]`)?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function leerEnlacesMarcados(raiz: HTMLElement, marca: string): (string | null)[] {
  const enlaces = [...raiz.querySelectorAll(`[data-prueba="${marca}"]`)];
  return enlaces.map((enlace) => enlace.getAttribute('href'));
}

describe('DialogoEventoComponent (HU-M09-03 CA03)', () => {
  it('muestra quién, cuándo, desde dónde, el motivo y el antes y después', () => {
    const raiz = abrirDialogoCon(crearEventoCorreccion());

    expect(leerTextoMarcado(raiz, 'fecha')).toBe('04/11/2026 09:10');
    expect(leerTextoMarcado(raiz, 'usuario')).toBe('admin.prueba');
    expect(leerTextoMarcado(raiz, 'ip')).toBe('10.0.0.8');
    expect(leerTextoMarcado(raiz, 'motivo')).toBe('La balanza marcó 31.80');
    expect(leerTextoMarcado(raiz, 'operacion')).toBe('Corrección');
    expect(leerTextoMarcado(raiz, 'antes')).toBe('31.50');
    expect(leerTextoMarcado(raiz, 'despues')).toBe('31.80');
  });

  it('el evento de un ingreso enlaza al ingreso, con su código', () => {
    const raiz = abrirDialogoCon(crearEventoCorreccion());

    expect(leerEnlacesMarcados(raiz, 'enlace-ingreso')).toEqual(['/consulta/ingresos/331']);
    expect(leerTextoMarcado(raiz, 'enlace-ingreso')).toBe('Ingreso ING-2026-00331');
  });

  it('si el servidor no resolvió el código, el enlace al ingreso usa su número', () => {
    const raiz = abrirDialogoCon(crearEventoCorreccion({ referencia: null }));

    expect(leerTextoMarcado(raiz, 'enlace-ingreso')).toBe('Ingreso #331');
  });

  it('el evento de un lote enlaza a los ingresos que afecta, no al lote (llega con FB5)', () => {
    const eventoDeLote = crearEvento({
      entidad: 'Lote',
      id_entidad: 12,
      referencia: null,
      ingresos_relacionados: [331, 332],
    });

    const raiz = abrirDialogoCon(eventoDeLote);

    expect(leerTextoMarcado(raiz, 'registro')).toBe('Lote · #12');
    expect(raiz.querySelector('[data-prueba="enlace-ingreso"]')).toBeNull();
    expect(leerEnlacesMarcados(raiz, 'enlace-relacionado')).toEqual([
      '/consulta/ingresos/331',
      '/consulta/ingresos/332',
    ]);
  });

  it('un evento sin ingreso asociado ni motivo no ofrece enlaces ni motivo', () => {
    const accesoRechazado = crearEvento({
      entidad: 'Usuario',
      id_entidad: 4,
      referencia: 'sup.prueba',
      usuario: null,
      accion: 'ACCESO_RECHAZADO',
      accion_texto: 'Acceso rechazado',
      direccion_ip: null,
    });

    const raiz = abrirDialogoCon(accesoRechazado);

    expect(leerTextoMarcado(raiz, 'usuario')).toBe('Sin sesión');
    expect(raiz.querySelector('[data-prueba="enlace-ingreso"]')).toBeNull();
    expect(raiz.querySelector('[data-prueba="motivo"]')).toBeNull();
    expect(raiz.querySelector('[data-prueba="ip"]')).toBeNull();
  });
});
