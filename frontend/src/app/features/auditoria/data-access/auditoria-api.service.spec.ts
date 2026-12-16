import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '@core/http/api-url.token';
import { crearPagina } from '../../../testing/fabricas';
import { AuditoriaApiService } from './auditoria-api.service';

describe('AuditoriaApiService (docs/contrato-api.md §8)', () => {
  let auditoriaApi: AuditoriaApiService;
  let servidorFalso: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    servidorFalso = TestBed.inject(HttpTestingController);
    auditoriaApi = TestBed.inject(AuditoriaApiService);
  });

  afterEach(() => servidorFalso.verify());

  it('combina usuario, acción y texto en una sola consulta (HU-M09-03 CA02)', () => {
    auditoriaApi
      .listarEventosDeAuditoria({ usuario: 'adm', accion: 'MODIFICAR', texto: 'ING-1' }, 2)
      .subscribe();

    const pedido = servidorFalso.expectOne(
      '/api/v1/auditoria/?usuario=adm&accion=MODIFICAR&texto=ING-1&page=2',
    );

    expect(pedido.request.method).toBe('GET');
    pedido.flush(crearPagina([]));
  });

  it('omite los filtros vacíos y pide la primera página', () => {
    auditoriaApi.listarEventosDeAuditoria({ usuario: '', accion: null, texto: '' }).subscribe();

    const pedido = servidorFalso.expectOne('/api/v1/auditoria/?page=1');

    pedido.flush(crearPagina([]));
  });
});
