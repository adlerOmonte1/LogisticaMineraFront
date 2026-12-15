import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../http/api-url.token';
import { ConsultaCabeceraApiService } from './consulta-cabecera-api.service';

describe('ConsultaCabeceraApiService (docs/contrato-api.md §6)', () => {
  it('busca con `q` y pide los avisos', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    const consultaCabeceraApi = TestBed.inject(ConsultaCabeceraApiService);
    const servidorFalso = TestBed.inject(HttpTestingController);

    consultaCabeceraApi.buscarIngresoOPlacaPorTexto('00012').subscribe();
    consultaCabeceraApi.obtenerAvisosPendientes().subscribe();

    servidorFalso
      .expectOne((peticion) => peticion.urlWithParams === '/api/v1/consulta/cabecera/?q=00012')
      .flush({});
    servidorFalso.expectOne('/api/v1/consulta/avisos/').flush({});
    servidorFalso.verify();
  });
});
