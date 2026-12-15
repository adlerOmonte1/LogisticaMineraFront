import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ErrorApi } from '@models/error-api.model';
import { estabilizar } from '../../../testing/estabilizar';
import { ConsultaCabeceraApiService } from '../../consulta/consulta-cabecera-api.service';
import { NotificacionService } from '../../notificacion/notificacion.service';
import { BusquedaCabeceraComponent } from './busqueda-cabecera.component';

describe('BusquedaCabeceraComponent (HU-M07-02 CA16 y CA17)', () => {
  let consultaCabeceraApi: jasmine.SpyObj<ConsultaCabeceraApiService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;
  let navegar: jasmine.Spy;

  function abrirBusquedaConServidorFalso() {
    consultaCabeceraApi = jasmine.createSpyObj<ConsultaCabeceraApiService>('ConsultaCabeceraApiService', [
      'buscarIngresoOPlacaPorTexto',
    ]);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', [
      'mostrarExito',
      'mostrarError',
      'mostrarRechazo',
    ]);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: ConsultaCabeceraApiService, useValue: consultaCabeceraApi },
        { provide: NotificacionService, useValue: notificacion },
      ],
    });
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(BusquedaCabeceraComponent);
    estabilizar(fixture);
    const raiz = fixture.nativeElement as HTMLElement;

    /** Escribe el texto en la búsqueda y aprieta Enter. */
    const buscar = (texto: string): void => {
      const campo = raiz.querySelector<HTMLInputElement>('[data-prueba="busqueda"]');
      if (campo) {
        campo.value = texto;
        campo.dispatchEvent(new Event('input'));
      }
      raiz.querySelector('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { raiz, buscar };
  }

  it('un código, o sus dígitos finales, abre el detalle del ingreso que dice el servidor', () => {
    const { buscar, raiz } = abrirBusquedaConServidorFalso();
    consultaCabeceraApi.buscarIngresoOPlacaPorTexto.and.returnValue(
      of({ tipo: 'INGRESO', id: 12, codigo: 'ING-2026-00012' }),
    );

    buscar(' 00012 ');

    expect(consultaCabeceraApi.buscarIngresoOPlacaPorTexto).toHaveBeenCalledOnceWith('00012');
    expect(navegar).toHaveBeenCalledWith(['/consulta/ingresos', 12]);
    expect(raiz.querySelector<HTMLInputElement>('[data-prueba="busqueda"]')?.value).toBe('');
  });

  it('cualquier otro texto lleva a la consulta con esa placa', () => {
    const { buscar } = abrirBusquedaConServidorFalso();
    consultaCabeceraApi.buscarIngresoOPlacaPorTexto.and.returnValue(of({ tipo: 'PLACA', placa: 'ABC' }));

    buscar('ABC');

    expect(navegar).toHaveBeenCalledWith(['/consulta'], { queryParams: { placa: 'ABC' } });
  });

  it('un texto vacío no consulta nada', () => {
    const { buscar } = abrirBusquedaConServidorFalso();

    buscar('   ');

    expect(consultaCabeceraApi.buscarIngresoOPlacaPorTexto).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('un rechazo del servidor se avisa con su mensaje y no navega', () => {
    const { buscar } = abrirBusquedaConServidorFalso();
    const rechazo = new ErrorApi(400, 'ERROR', 'Texto no válido');
    consultaCabeceraApi.buscarIngresoOPlacaPorTexto.and.returnValue(throwError(() => rechazo));

    buscar('??');

    expect(notificacion.mostrarRechazo).toHaveBeenCalledOnceWith(rechazo);
    expect(navegar).not.toHaveBeenCalled();
  });

  it('en el teléfono queda un acceso directo a la consulta', () => {
    const { raiz } = abrirBusquedaConServidorFalso();

    const acceso = raiz.querySelector('[data-prueba="busqueda-en-el-telefono"]');

    expect(acceso?.getAttribute('href')).toBe('/consulta');
  });
});
