import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '@core/http/api-url.token';
import { ArchivoDescargado } from '@core/http/descarga.service';
import { crearConsolidado } from '../../../testing/fabricas';
import { ConsolidacionApiService } from './consolidacion-api.service';

describe('ConsolidacionApiService (docs/contrato-api.md §7)', () => {
  let consolidacionApi: ConsolidacionApiService;
  let servidorFalso: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    consolidacionApi = TestBed.inject(ConsolidacionApiService);
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidorFalso.verify());

  it('pide el total del mes con su año y su mes (HU-M08-01)', () => {
    consolidacionApi.obtenerConsolidadoDelMes({ anio: 2026, mes: 11 }).subscribe();

    const pedido = servidorFalso.expectOne('/api/v1/consolidacion/mensual/?anio=2026&mes=11');

    expect(pedido.request.method).toBe('GET');
    pedido.flush(crearConsolidado());
  });

  it('exporta el mismo periodo como archivo, con el nombre que pone el servidor (HU-M08-02 CA01)', () => {
    let archivoRecibido: ArchivoDescargado | undefined;

    consolidacionApi
      .exportarConsolidadoEnXlsx({ anio: 2026, mes: 10 })
      .subscribe((archivo) => (archivoRecibido = archivo));
    const pedido = servidorFalso.expectOne('/api/v1/consolidacion/mensual/exportar/?anio=2026&mes=10');
    pedido.flush(new Blob(['xlsx']), {
      headers: { 'Content-Disposition': 'attachment; filename="consolidado_2026_10.xlsx"' },
    });

    expect(pedido.request.responseType).toBe('blob');
    expect(archivoRecibido?.nombre).toBe('consolidado_2026_10.xlsx');
  });
});
