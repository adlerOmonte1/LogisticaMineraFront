import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '@core/http/api-url.token';
import { UsuariosApiService } from './usuarios-api.service';

describe('UsuariosApiService', () => {
  let controlador: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  it('UsuariosApiService arma cada ruta y método del contrato (§2.2)', () => {
    const usuariosApi = TestBed.inject(UsuariosApiService);
    usuariosApi.listarUsuariosConFiltro({ rol: 'SUPERVISOR', incluir_inactivos: true }, 2).subscribe();
    usuariosApi.obtenerDetalleDelUsuario(4).subscribe();
    usuariosApi
      .registrarUsuarioNuevo({
        username: 'u',
        nombres: 'n',
        apellidos: 'a',
        password: 'p',
        rol: 'SUPERVISOR',
      })
      .subscribe();
    usuariosApi.actualizarDatosDelUsuario(4, { rol: 'ADMINISTRATIVO' }).subscribe();
    usuariosApi.desactivarUsuario(4).subscribe();
    usuariosApi.reactivarUsuario(4).subscribe();
    usuariosApi.restablecerClaveTemporalDelUsuario(4).subscribe();

    const esperadas: [string, string][] = [
      ['GET', '/api/v1/usuarios/?rol=SUPERVISOR&incluir_inactivos=1&page=2'],
      ['GET', '/api/v1/usuarios/4/'],
      ['POST', '/api/v1/usuarios/'],
      ['PATCH', '/api/v1/usuarios/4/'],
      ['PATCH', '/api/v1/usuarios/4/desactivar/'],
      ['PATCH', '/api/v1/usuarios/4/reactivar/'],
      ['POST', '/api/v1/usuarios/4/restablecer-clave/'],
    ];
    for (const [metodo, url] of esperadas) {
      controlador
        .expectOne((peticion) => peticion.method === metodo && peticion.urlWithParams === url)
        .flush({});
    }
  });
});
