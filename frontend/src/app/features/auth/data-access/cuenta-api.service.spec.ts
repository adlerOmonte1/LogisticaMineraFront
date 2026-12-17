import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '@core/http/api-url.token';
import { CuentaApiService } from './cuenta-api.service';

describe('CuentaApiService', () => {
  let controlador: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  it('envía la clave actual y la nueva al cambiar la propia clave', () => {
    const cambio = { password_actual: 'a', password_nueva: 'b', password_nueva_confirmacion: 'b' };
    TestBed.inject(CuentaApiService).actualizarLaPropiaClave(cambio).subscribe();
    const peticion = controlador.expectOne('/api/v1/usuarios/cambiar-clave/');
    expect(peticion.request.body).toEqual(cambio);
    peticion.flush({ mensaje: 'ok' });
  });
});
