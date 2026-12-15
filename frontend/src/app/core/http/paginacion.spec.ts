import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { paginaDe } from '../../testing/fabricas';
import { pedirTodasLasPaginas } from './paginacion';

describe('pedirTodasLasPaginas', () => {
  let http: HttpClient;
  let servidorFalso: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpClient);
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidorFalso.verify());

  it('pide ?page=n+1 sobre la misma ruta mientras haya next, sin seguir la URL absoluta', () => {
    let filas: number[] = [];
    pedirTodasLasPaginas<number>(http, '/api/v1/catalogo/vehiculos/').subscribe(
      (todasLasFilas) => (filas = todasLasFilas),
    );

    servidorFalso
      .expectOne('/api/v1/catalogo/vehiculos/?page=1')
      .flush(paginaDe([1, 2], 'http://otro-host:8000/api/v1/catalogo/vehiculos/?page=2'));
    servidorFalso
      .expectOne('/api/v1/catalogo/vehiculos/?page=2')
      .flush(paginaDe([3], 'http://otro-host/?page=3'));
    servidorFalso.expectOne('/api/v1/catalogo/vehiculos/?page=3').flush(paginaDe([4]));

    expect(filas).toEqual([1, 2, 3, 4]);
  });
});
