import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { SesionService } from '@core/sesion/sesion.service';
import { DatosDialogoEnvio } from '@shared/dialogos/dialogo-envio.base';
import { crearRespuestaLogin, crearVehiculo, paginaDe } from '../../../testing/fabricas';
import { TiposMineralApiService } from '@core/catalogo/tipos-mineral-api.service';
import { TransportistasApiService } from '@core/catalogo/transportistas-api.service';
import { VehiculosApiService } from '@core/catalogo/vehiculos-api.service';
import { TiposMineralPage } from './tipos-mineral/tipos-mineral.page';
import { TransportistasPage } from './transportistas/transportistas.page';
import { VehiculosPage } from './vehiculos/vehiculos.page';

describe('Páginas del catálogo', () => {
  let dialogos: jasmine.SpyObj<DialogosService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;
  let vehiculos: jasmine.SpyObj<VehiculosApiService>;
  let transportistas: jasmine.SpyObj<TransportistasApiService>;
  let tipos: jasmine.SpyObj<TiposMineralApiService>;
  const metodos = [
    'listarPorPagina',
    'listarTodosLosVigentes',
    'registrarNuevo',
    'actualizarPorId',
    'desactivarPorId',
    'reactivarPorId',
  ] as const;

  beforeEach(() => {
    dialogos = jasmine.createSpyObj<DialogosService>('DialogosService', [
      'abrirDialogo',
      'pedirConfirmacion',
    ]);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', [
      'mostrarExito',
      'mostrarRechazo',
    ]);
    vehiculos = jasmine.createSpyObj<VehiculosApiService>('VehiculosApiService', [
      ...metodos,
      'actualizarTara',
    ]);
    transportistas = jasmine.createSpyObj<TransportistasApiService>('TransportistasApiService', [...metodos]);
    tipos = jasmine.createSpyObj<TiposMineralApiService>('TiposMineralApiService', [...metodos]);
    vehiculos.listarPorPagina.and.returnValue(
      of(
        paginaDe([
          crearVehiculo(),
          crearVehiculo({ id: 8, placa: 'XYZ-987', pendiente_destare: true, tara_tn: null }),
        ]),
      ),
    );
    transportistas.listarPorPagina.and.returnValue(of(paginaDe([])));
    transportistas.listarTodosLosVigentes.and.returnValue(of([]));
    tipos.listarPorPagina.and.returnValue(of(paginaDe([])));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: DialogosService, useValue: dialogos },
        { provide: NotificacionService, useValue: notificacion },
        { provide: VehiculosApiService, useValue: vehiculos },
        { provide: TransportistasApiService, useValue: transportistas },
        { provide: TiposMineralApiService, useValue: tipos },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  function montarVehiculos() {
    const fixture = TestBed.createComponent(VehiculosPage);
    fixture.detectChanges();
    return fixture;
  }

  it('vehículos: muestra «Pendiente de destare» cuando no hay tara (HU-M02-01 CA08)', () => {
    const elemento: HTMLElement = montarVehiculos().nativeElement;
    expect(elemento.textContent).toContain('ABC-123');
    expect(elemento.textContent).toContain('Pendiente de destare');
  });

  it('vehículos: filtra por titularidad y por placa normalizada', () => {
    const pagina = montarVehiculos().componentInstance;
    pagina.filtrarPorTitularidad('EXTERNO');
    pagina.buscarPlaca(' abc-123 ');
    expect(vehiculos.listarPorPagina).toHaveBeenCalledWith(
      jasmine.objectContaining({ titularidad: 'EXTERNO', placa: 'ABC-123' }),
      1,
    );
  });

  it('vehículos: la edición envía solo lo que cambió', () => {
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    const vehiculo = crearVehiculo();
    montarVehiculos().componentInstance.editar(vehiculo);

    const datos = dialogos.abrirDialogo.calls.mostRecent().args[1] as DatosDialogoEnvio<object, unknown>;
    vehiculos.actualizarPorId.and.returnValue(of(vehiculo));
    datos
      .guardar({ placa: 'ABC-123', tipo_titularidad: 'PROPIO', capacidad_tn: '32.00', transportista: null })
      .subscribe();
    expect(vehiculos.actualizarPorId).toHaveBeenCalledWith(7, { capacidad_tn: '32.00' });
  });

  it('vehículos: el alta recibe los transportistas vigentes y avisa al guardar', () => {
    dialogos.abrirDialogo.and.returnValue(of(crearVehiculo()));
    montarVehiculos().componentInstance.crear();
    expect(transportistas.listarTodosLosVigentes).toHaveBeenCalled();
    expect(notificacion.mostrarExito).toHaveBeenCalledWith('Vehículo registrado');
  });

  it('vehículos: solo el Administrador ve «Modificar tara» (HU-M02-01 CA09)', () => {
    TestBed.inject(SesionService).guardarSesionIniciada(crearRespuestaLogin('ADMINISTRATIVO'));
    const fixture = montarVehiculos();
    expect(
      (fixture.componentInstance as unknown as { puedeModificarTara(): boolean }).puedeModificarTara(),
    ).toBeFalse();
    TestBed.inject(SesionService).guardarSesionIniciada(crearRespuestaLogin('ADMINISTRADOR'));
    expect(
      (fixture.componentInstance as unknown as { puedeModificarTara(): boolean }).puedeModificarTara(),
    ).toBeTrue();
  });

  it('vehículos: modificar la tara abre su diálogo', () => {
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    montarVehiculos().componentInstance.modificarTara(crearVehiculo());
    expect(dialogos.abrirDialogo).toHaveBeenCalled();
  });

  it('dar de baja muestra el mensaje del servidor, o el de la interfaz si no viene (D-07)', () => {
    dialogos.pedirConfirmacion.and.returnValue(of(true));
    const pagina = montarVehiculos().componentInstance;
    vehiculos.desactivarPorId.and.returnValue(
      of({ ...crearVehiculo(), mensaje: 'El vehículo se desactivó porque tiene ingresos registrados' }),
    );
    pagina.desactivar(crearVehiculo());
    vehiculos.reactivarPorId.and.returnValue(of(crearVehiculo()));
    pagina.reactivar(crearVehiculo());

    expect(notificacion.mostrarExito).toHaveBeenCalledWith(
      'El vehículo se desactivó porque tiene ingresos registrados',
    );
    expect(notificacion.mostrarExito).toHaveBeenCalledWith('Vehículo reactivado');
  });

  it('mostrar dados de baja recarga incluyendo inactivos', () => {
    montarVehiculos().componentInstance.mostrarInactivos(true);
    expect(vehiculos.listarPorPagina).toHaveBeenCalledWith(
      jasmine.objectContaining({ incluir_inactivos: true }),
      1,
    );
  });

  it('tipos de mineral: la edición solo envía el nombre (RN-M02-16)', () => {
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    const fixture = TestBed.createComponent(TiposMineralPage);
    fixture.detectChanges();
    const tipo = { id: 2, codigo: 'MOA', nombre: 'Óxido', unidad_medida: 'TONELADA' as const, activo: true };
    fixture.componentInstance.editar(tipo);
    const datos = dialogos.abrirDialogo.calls.mostRecent().args[1] as DatosDialogoEnvio<
      { codigo: string; nombre: string },
      unknown
    >;
    tipos.actualizarPorId.and.returnValue(of(tipo));
    datos.guardar({ codigo: 'OTRO', nombre: 'Óxido rojo' }).subscribe();
    expect(tipos.actualizarPorId).toHaveBeenCalledWith(2, { nombre: 'Óxido rojo' });

    fixture.componentInstance.crear();
    expect(dialogos.abrirDialogo).toHaveBeenCalledTimes(2);
  });

  it('transportistas: alta y edición abren su diálogo', () => {
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    const fixture = TestBed.createComponent(TransportistasPage);
    fixture.detectChanges();
    const transportista = { id: 1, razon_social: 'TH', ruc: '20123456789', activo: true };
    fixture.componentInstance.crear();
    fixture.componentInstance.editar(transportista);
    const datos = dialogos.abrirDialogo.calls.mostRecent().args[1] as DatosDialogoEnvio<object, unknown>;
    transportistas.actualizarPorId.and.returnValue(of(transportista));
    datos.guardar({ razon_social: 'TH', ruc: '20999999999' }).subscribe();
    expect(transportistas.actualizarPorId).toHaveBeenCalledWith(1, { ruc: '20999999999' });
  });
});
