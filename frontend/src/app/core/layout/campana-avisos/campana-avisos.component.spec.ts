import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { crearAviso, crearRespuestaAvisos } from '../../../testing/fabricas';
import { estabilizar } from '../../../testing/estabilizar';
import { AvisosService } from '../../consulta/avisos.service';
import { ConsultaCabeceraApiService } from '../../consulta/consulta-cabecera-api.service';
import { CampanaAvisosComponent } from './campana-avisos.component';

/** Una pantalla vacía, para tener a dónde navegar en las pruebas. */
@Component({ standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class PaginaVaciaComponent {}

describe('CampanaAvisosComponent (HU-M07-04 CA06 a CA10)', () => {
  let consultaCabeceraApi: jasmine.SpyObj<ConsultaCabeceraApiService>;

  /** Abre la campana con un servidor falso que responde esos avisos. */
  function abrirCampanaConAvisos(avisosDelServidor = [crearAviso()], mensaje: string | null = null) {
    consultaCabeceraApi = jasmine.createSpyObj<ConsultaCabeceraApiService>('ConsultaCabeceraApiService', [
      'obtenerAvisosPendientes',
    ]);
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(
      of(crearRespuestaAvisos(avisosDelServidor, mensaje)),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'otra', component: PaginaVaciaComponent }]),
        provideNoopAnimations(),
        { provide: ConsultaCabeceraApiService, useValue: consultaCabeceraApi },
      ],
    });
    const fixture = TestBed.createComponent(CampanaAvisosComponent);
    estabilizar(fixture);
    return { fixture, raiz: fixture.nativeElement as HTMLElement };
  }

  function abrirElPanel(raiz: HTMLElement, fixture: { detectChanges: () => void }): void {
    raiz.querySelector<HTMLButtonElement>('[data-prueba="campana"]')?.click();
    fixture.detectChanges();
  }

  function leerContador(raiz: HTMLElement): string | undefined {
    return raiz.querySelector('.mat-badge-content')?.textContent?.trim();
  }

  function leerEtiquetaDeLaCampana(raiz: HTMLElement): string | null | undefined {
    return raiz.querySelector('button')?.getAttribute('aria-label');
  }

  it('muestra el contador de avisos pendientes, también en su etiqueta accesible', () => {
    const { raiz } = abrirCampanaConAvisos([
      crearAviso(),
      crearAviso({ tipo: 'SIN_LOTE', enlace: '/lotes' }),
    ]);

    expect(leerContador(raiz)).toBe('2');
    expect(leerEtiquetaDeLaCampana(raiz)).toBe('Avisos: 2 pendientes');
  });

  it('con más de nueve avisos el contador dice «9+»', () => {
    const doceAvisos = Array.from({ length: 12 }, () => crearAviso());

    const { raiz } = abrirCampanaConAvisos(doceAvisos);

    expect(leerContador(raiz)).toBe('9+');
  });

  it('sin avisos no hay contador y el panel dice el mensaje del servidor (CA09)', () => {
    const { fixture, raiz } = abrirCampanaConAvisos([], 'No hay nada pendiente');

    abrirElPanel(raiz, fixture);

    expect(leerEtiquetaDeLaCampana(raiz)).toBe('Avisos: nada pendiente');
    expect(document.querySelector('[data-prueba="sin-avisos"]')?.textContent).toContain(
      'No hay nada pendiente',
    );
  });

  it('cada aviso lleva con un paso a la pantalla que el servidor indica (CA06, CA07)', () => {
    const loteListo = crearAviso({
      tipo: 'LOTE_LISTO',
      titulo: 'Lote A listo para cerrar con su destino',
      enlace: '/lotes/12/cerrar',
    });
    const { fixture, raiz } = abrirCampanaConAvisos([crearAviso(), loteListo]);

    abrirElPanel(raiz, fixture);

    const enlaces = [...document.querySelectorAll('[data-prueba="aviso"]')].map((enlace) =>
      enlace.getAttribute('href'),
    );
    const titulos = [...document.querySelectorAll('[data-prueba="aviso-titulo"]')].map(
      (titulo) => titulo.textContent,
    );
    expect(enlaces).toEqual(['/ingresos/destares', '/lotes/12/cerrar']);
    expect(titulos).toContain('ING-2026-00331 espera el destare');
  });

  it('se piden al abrir la sesión, al abrir el panel, al navegar y al volver a la pestaña (RNF-M07-16)', async () => {
    const { fixture, raiz } = abrirCampanaConAvisos();
    const alAbrirLaSesion = consultaCabeceraApi.obtenerAvisosPendientes.calls.count();

    abrirElPanel(raiz, fixture);
    const alAbrirElPanel = consultaCabeceraApi.obtenerAvisosPendientes.calls.count();
    await TestBed.inject(Router).navigateByUrl('/otra');
    const alNavegar = consultaCabeceraApi.obtenerAvisosPendientes.calls.count();
    spyOnProperty(document, 'visibilityState', 'get').and.returnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    const alVolverALaPestana = consultaCabeceraApi.obtenerAvisosPendientes.calls.count();

    expect([alAbrirLaSesion, alAbrirElPanel, alNavegar, alVolverALaPestana]).toEqual([1, 2, 3, 4]);
  });

  it('con la pestaña oculta no los pide', () => {
    const { fixture } = abrirCampanaConAvisos();
    spyOnProperty(document, 'visibilityState', 'get').and.returnValue('hidden');

    document.dispatchEvent(new Event('visibilitychange'));

    expect(consultaCabeceraApi.obtenerAvisosPendientes).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('un aviso desaparece tras resolverse: la siguiente lectura ya no lo trae (CA10)', async () => {
    const { fixture, raiz } = abrirCampanaConAvisos();
    const contadorAntes = leerContador(raiz);
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(
      of(crearRespuestaAvisos([], 'No hay nada pendiente')),
    );

    await TestBed.inject(Router).navigateByUrl('/otra');
    estabilizar(fixture);

    expect(contadorAntes).toBe('1');
    expect(leerEtiquetaDeLaCampana(raiz)).toBe('Avisos: nada pendiente');
  });

  it('al cerrarse el armazón olvida los avisos del usuario', () => {
    const { fixture } = abrirCampanaConAvisos();
    const avisos = TestBed.inject(AvisosService);
    const antesDeCerrar = avisos.pendientes().length;

    fixture.destroy();

    expect(antesDeCerrar).toBe(1);
    expect(avisos.pendientes()).toEqual([]);
  });
});
