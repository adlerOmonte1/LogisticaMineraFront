import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../http/api-url.token';
import { Transportista } from '@models/transportista.model';
import { paginaDe } from '../../testing/fabricas';
import { TiposMineralApiService } from './tipos-mineral-api.service';
import { TransportistasApiService } from './transportistas-api.service';
import { VehiculosApiService } from './vehiculos-api.service';

describe('data-access del catálogo', () => {
  let servidorFalso: HttpTestingController;
  const transportista: Transportista = {
    id: 1,
    razon_social: 'Transportes Huallaga',
    ruc: '20123456789',
    activo: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api/v1' }],
    });
    servidorFalso = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidorFalso.verify());

  it('lista con filtros e incluir_inactivos', () => {
    TestBed.inject(VehiculosApiService)
      .listarPorPagina({ titularidad: 'EXTERNO', placa: null, incluir_inactivos: true }, 3)
      .subscribe();
    servidorFalso
      .expectOne('/api/v1/catalogo/vehiculos/?titularidad=EXTERNO&incluir_inactivos=1&page=3')
      .flush(paginaDe([]));
  });

  it('guarda los vigentes en memoria y los olvida con cada escritura propia (D-F16)', () => {
    const transportistasApi = TestBed.inject(TransportistasApiService);
    let vigentes: Transportista[] = [];
    transportistasApi.listarTodosLosVigentes().subscribe((recibidos) => (vigentes = recibidos));
    servidorFalso.expectOne('/api/v1/catalogo/transportistas/?page=1').flush(paginaDe([transportista]));

    transportistasApi.listarTodosLosVigentes().subscribe();
    servidorFalso.expectNone('/api/v1/catalogo/transportistas/?page=1');
    expect(vigentes).toEqual([transportista]);

    transportistasApi.desactivarPorId(1).subscribe();
    servidorFalso
      .expectOne({ method: 'PATCH', url: '/api/v1/catalogo/transportistas/1/desactivar/' })
      .flush(transportista);
    transportistasApi.listarTodosLosVigentes().subscribe();
    servidorFalso.expectOne('/api/v1/catalogo/transportistas/?page=1').flush(paginaDe([]));
  });

  it('si el pedido de vigentes falla, no se guarda el error: el siguiente vuelve a pedir', () => {
    const transportistasApi = TestBed.inject(TransportistasApiService);
    transportistasApi.listarTodosLosVigentes().subscribe({ error: () => undefined });
    servidorFalso
      .expectOne('/api/v1/catalogo/transportistas/?page=1')
      .flush(null, { status: 500, statusText: 'Falla del servidor' });
    transportistasApi.listarTodosLosVigentes().subscribe();
    servidorFalso.expectOne('/api/v1/catalogo/transportistas/?page=1').flush(paginaDe([]));
  });

  it('crea, edita, obtiene y reactiva con las rutas del contrato (§3)', () => {
    const tiposMineralApi = TestBed.inject(TiposMineralApiService);
    tiposMineralApi.registrarNuevo({ codigo: 'MOA', nombre: 'Óxido A' }).subscribe();
    tiposMineralApi.actualizarPorId(2, { nombre: 'Óxido B' }).subscribe();
    tiposMineralApi.obtenerPorId(2).subscribe();
    tiposMineralApi.reactivarPorId(2).subscribe();
    servidorFalso.expectOne({ method: 'POST', url: '/api/v1/catalogo/tipos-mineral/' }).flush({});
    servidorFalso.expectOne({ method: 'PATCH', url: '/api/v1/catalogo/tipos-mineral/2/' }).flush({});
    servidorFalso.expectOne({ method: 'GET', url: '/api/v1/catalogo/tipos-mineral/2/' }).flush({});
    servidorFalso
      .expectOne({ method: 'PATCH', url: '/api/v1/catalogo/tipos-mineral/2/reactivar/' })
      .flush({});
  });

  it('modifica la tara con su motivo (HU-M02-01 CA11)', () => {
    TestBed.inject(VehiculosApiService)
      .actualizarTara(7, { tara_tn: '12.50', motivo: 'Nueva carrocería' })
      .subscribe();
    const peticion = servidorFalso.expectOne({ method: 'PATCH', url: '/api/v1/catalogo/vehiculos/7/tara/' });
    expect(peticion.request.body).toEqual({ tara_tn: '12.50', motivo: 'Nueva carrocería' });
    peticion.flush({});
  });
});
