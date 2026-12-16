import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { ErrorApi } from '@models/error-api.model';
import { AccionEvento, ETIQUETA_ACCION, Evento, FiltroAuditoria } from '@models/evento.model';
import { Pagina } from '@models/pagina.model';
import { estabilizar } from '../../../../testing/estabilizar';
import { crearEvento, crearEventoCorreccion, crearPagina } from '../../../../testing/fabricas';
import { AuditoriaApiService } from '../../data-access/auditoria-api.service';
import { DialogoEventoComponent } from '../../ui/dialogo-evento/dialogo-evento.component';
import { AuditoriaPage, contarFiltrosActivos } from './auditoria.page';

const FILTRO_VACIO: FiltroAuditoria = { usuario: '', accion: null, texto: '' };

/** Escribe en un campo de la barra de filtros y lo deja, como al pulsar Enter o salir del campo. */
function escribirEnElFiltro(raiz: HTMLElement, marca: string, texto: string): void {
  const campo = raiz.querySelector<HTMLInputElement>(`[data-prueba="${marca}"]`);
  if (campo === null) {
    throw new Error(`No existe el filtro ${marca}`);
  }
  campo.value = texto;
  campo.dispatchEvent(new Event('change'));
}

/** Elige una acción de la lista por su texto en pantalla: 'MODIFICAR' → la opción «Modificar». */
function elegirAccion(raiz: HTMLElement, accion: AccionEvento): void {
  const lista = raiz.querySelector<HTMLSelectElement>('[data-prueba="accion"]');
  if (lista === null) {
    throw new Error('No existe el filtro de acción');
  }
  const opciones = [...lista.options];
  lista.selectedIndex = opciones.findIndex((opcion) => opcion.text === ETIQUETA_ACCION[accion]);
  lista.dispatchEvent(new Event('change'));
}

function leerFiltro(raiz: HTMLElement, marca: string): string {
  return raiz.querySelector<HTMLInputElement>(`[data-prueba="${marca}"]`)?.value ?? '';
}

describe('contarFiltrosActivos', () => {
  it('cuenta solo los filtros con valor', () => {
    expect(contarFiltrosActivos(FILTRO_VACIO)).toBe(0);
    expect(contarFiltrosActivos({ usuario: 'adm', accion: null, texto: 'V2K-841' })).toBe(2);
    expect(contarFiltrosActivos({ usuario: 'adm', accion: 'ANULAR', texto: 'V2K-841' })).toBe(3);
  });
});

describe('AuditoriaPage (HU-M09-03)', () => {
  let auditoriaApi: jasmine.SpyObj<AuditoriaApiService>;
  let dialogos: jasmine.SpyObj<DialogosService>;

  beforeEach(() => {
    auditoriaApi = jasmine.createSpyObj<AuditoriaApiService>('AuditoriaApiService', [
      'listarEventosDeAuditoria',
    ]);
    auditoriaApi.listarEventosDeAuditoria.and.returnValue(
      of(crearPagina([crearEventoCorreccion(), crearEvento()])),
    );
    dialogos = jasmine.createSpyObj<DialogosService>('DialogosService', ['abrirDialogo']);
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: AuditoriaApiService, useValue: auditoriaApi },
        { provide: DialogosService, useValue: dialogos },
      ],
    });
  });

  /** Abre la auditoría; como hace el router, entrega siempre `texto`, aunque la URL no lo traiga. */
  function abrirAuditoria(textoDeLaUrl?: string) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AuditoriaPage);
    fixture.componentRef.setInput('texto', textoDeLaUrl);
    estabilizar(fixture);
    return { fixture, raiz: fixture.nativeElement as HTMLElement };
  }

  it('abre con todos los eventos, en el orden del servidor: del más reciente al más antiguo (CA01)', () => {
    const { raiz } = abrirAuditoria();

    const filas = [...raiz.querySelectorAll('[data-prueba="fila-evento"]')];

    expect(auditoriaApi.listarEventosDeAuditoria).toHaveBeenCalledOnceWith(FILTRO_VACIO, 1);
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('04/11/2026 09:10');
    expect(filas[0].textContent).toContain('admin.prueba');
    expect(filas[0].textContent).toContain('Ingreso · ING-2026-00331');
    expect(filas[0].textContent).toContain('Corrección');
    expect(filas[1].textContent).toContain('03/11/2026 16:37');
  });

  it('el texto que trae la URL filtra desde el primer momento y se ve en el campo', () => {
    const { raiz } = abrirAuditoria('ING-2026-00331');

    expect(auditoriaApi.listarEventosDeAuditoria).toHaveBeenCalledOnceWith(
      { ...FILTRO_VACIO, texto: 'ING-2026-00331' },
      1,
    );
    expect(leerFiltro(raiz, 'texto')).toBe('ING-2026-00331');
  });

  it('con el router, filtra por el texto de la URL al entrar y otra vez cuando cambia', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'auditoria', component: AuditoriaPage }], withComponentInputBinding()),
      ],
    });
    const navegador = await RouterTestingHarness.create();

    await navegador.navigateByUrl('/auditoria');
    await navegador.navigateByUrl('/auditoria?texto=ING-2026-00331');

    expect(auditoriaApi.listarEventosDeAuditoria.calls.allArgs()).toEqual([
      [FILTRO_VACIO, 1],
      [{ ...FILTRO_VACIO, texto: 'ING-2026-00331' }, 1],
    ]);
  });

  it('combina los filtros de usuario, acción y texto, sin espacios sobrantes y desde la página 1 (CA02)', () => {
    const { fixture, raiz } = abrirAuditoria();

    escribirEnElFiltro(raiz, 'usuario', '  admin.prueba ');
    elegirAccion(raiz, 'MODIFICAR');
    escribirEnElFiltro(raiz, 'texto', 'V2K-841');
    estabilizar(fixture);

    expect(auditoriaApi.listarEventosDeAuditoria.calls.mostRecent().args).toEqual([
      { usuario: 'admin.prueba', accion: 'MODIFICAR', texto: 'V2K-841' },
      1,
    ]);
    expect(raiz.querySelector('[data-prueba="filtros-activos"]')?.textContent?.trim()).toBe('3');
  });

  it('«Limpiar filtros» quita todos los filtros', () => {
    const { fixture, raiz } = abrirAuditoria('ING-2026-00331');

    raiz.querySelector<HTMLButtonElement>('[data-prueba="limpiar"]')?.click();
    estabilizar(fixture);

    expect(auditoriaApi.listarEventosDeAuditoria.calls.mostRecent().args).toEqual([FILTRO_VACIO, 1]);
    expect(leerFiltro(raiz, 'texto')).toBe('');
  });

  it('al cambiar de filtro rápido muestra la última consulta aunque la anterior responda después', () => {
    const { fixture, raiz } = abrirAuditoria();
    const respuestaPorUsuario = new Subject<Pagina<Evento>>();
    const respuestaPorTexto = new Subject<Pagina<Evento>>();
    auditoriaApi.listarEventosDeAuditoria.and.returnValues(respuestaPorUsuario, respuestaPorTexto);

    escribirEnElFiltro(raiz, 'usuario', 'sup.prueba');
    escribirEnElFiltro(raiz, 'texto', 'ING-2026-00331');
    respuestaPorTexto.next(crearPagina([crearEventoCorreccion()]));
    respuestaPorUsuario.next(crearPagina([crearEvento(), crearEvento({ id: 903 })]));
    estabilizar(fixture);

    expect(raiz.querySelectorAll('[data-prueba="fila-evento"]').length).toBe(1);
    expect(respuestaPorUsuario.observed).toBeFalse();
  });

  it('sin resultados muestra el mensaje del servidor y ninguna fila (CA04)', () => {
    auditoriaApi.listarEventosDeAuditoria.and.returnValue(
      of(crearPagina([], 'No hay eventos con estos filtros')),
    );

    const { raiz } = abrirAuditoria();

    expect(raiz.querySelector('[role="status"]')?.textContent).toContain('No hay eventos con estos filtros');
    expect(raiz.querySelector('[data-prueba="fila-evento"]')).toBeNull();
  });

  it('el detalle de un evento se abre en su diálogo, con el evento elegido', () => {
    const { raiz } = abrirAuditoria();

    raiz.querySelector<HTMLButtonElement>('[data-prueba="ver-detalle"]')?.click();

    expect(dialogos.abrirDialogo).toHaveBeenCalledOnceWith(DialogoEventoComponent, crearEventoCorreccion());
  });

  it('un rechazo del servidor se muestra literal', () => {
    auditoriaApi.listarEventosDeAuditoria.and.returnValue(
      throwError(() => new ErrorApi(403, 'ACCION_NO_AUTORIZADA', 'Acción no autorizada para su rol')),
    );

    const { raiz } = abrirAuditoria();

    expect(raiz.querySelector('[role=alert]')?.textContent).toContain('Acción no autorizada para su rol');
  });
});
