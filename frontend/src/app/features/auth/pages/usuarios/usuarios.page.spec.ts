import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Subject, of, throwError } from 'rxjs';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { ErrorApi } from '@models/error-api.model';
import { UsuarioDetalle, UsuarioResumen } from '@models/usuario.model';
import { paginaDe } from '../../../../testing/fabricas';
import { UsuariosApiService } from '../../data-access/usuarios-api.service';
import { DialogoClaveTemporalComponent } from '../../ui/dialogo-clave-temporal.component';
import { UsuariosPage } from './usuarios.page';

describe('UsuariosPage', () => {
  const usuario: UsuarioResumen = {
    id: 9,
    username: 'jcondor',
    nombres: 'Juan',
    apellidos: 'Cóndor',
    rol: 'SUPERVISOR',
    is_active: true,
  };
  let usuariosApi: jasmine.SpyObj<UsuariosApiService>;
  let dialogos: jasmine.SpyObj<DialogosService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;

  beforeEach(() => {
    usuariosApi = jasmine.createSpyObj<UsuariosApiService>('UsuariosApiService', [
      'listar',
      'obtener',
      'crear',
      'editar',
      'desactivar',
      'reactivar',
      'restablecerClave',
    ]);
    usuariosApi.listar.and.returnValue(of(paginaDe([usuario])));
    dialogos = jasmine.createSpyObj<DialogosService>('DialogosService', [
      'abrirDialogo',
      'pedirConfirmacion',
    ]);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', [
      'mostrarExito',
      'mostrarRechazo',
    ]);
    TestBed.configureTestingModule({
      imports: [UsuariosPage],
      providers: [
        provideNoopAnimations(),
        { provide: UsuariosApiService, useValue: usuariosApi },
        { provide: DialogosService, useValue: dialogos },
        { provide: NotificacionService, useValue: notificacion },
      ],
    });
  });

  function montar() {
    const fixture = TestBed.createComponent(UsuariosPage);
    fixture.detectChanges();
    return fixture;
  }

  it('carga la lista y la muestra', () => {
    const fixture = montar();
    expect(usuariosApi.listar).toHaveBeenCalledWith({ rol: null, incluir_inactivos: false }, 1);
    expect(fixture.nativeElement.textContent).toContain('jcondor');
  });

  it('filtra por rol y por inactivos desde la primera página', () => {
    const fixture = montar();
    fixture.componentInstance.filtrarPorRol('ADMINISTRADOR');
    fixture.componentInstance.mostrarInactivos(true);
    expect(usuariosApi.listar).toHaveBeenCalledWith({ rol: 'ADMINISTRADOR', incluir_inactivos: true }, 1);
  });

  it('desactiva tras confirmar y muestra el mensaje del servidor (HU-M01-02 CA03)', () => {
    dialogos.pedirConfirmacion.and.returnValue(of(true));
    usuariosApi.desactivar.and.returnValue(
      of({ ...usuario, is_active: false, date_joined: '', mensaje: 'Usuario desactivado' }),
    );
    montar().componentInstance.desactivar(usuario);
    expect(usuariosApi.desactivar).toHaveBeenCalledWith(9);
    expect(notificacion.mostrarExito).toHaveBeenCalledWith('Usuario desactivado');
  });

  it('si no se confirma, no hace nada', () => {
    dialogos.pedirConfirmacion.and.returnValue(of(false));
    montar().componentInstance.reactivar(usuario);
    expect(usuariosApi.reactivar).not.toHaveBeenCalled();
  });

  it('un rechazo (desactivar la propia cuenta) se muestra literal (CA09)', () => {
    const error = new ErrorApi(400, 'DESACTIVAR_PROPIA', 'No puede desactivar su propia cuenta');
    dialogos.pedirConfirmacion.and.returnValue(of(true));
    usuariosApi.desactivar.and.returnValue(throwError(() => error));
    montar().componentInstance.desactivar(usuario);
    expect(notificacion.mostrarRechazo).toHaveBeenCalledWith(error);
  });

  it('restablece la clave y la muestra una vez (CA08)', () => {
    dialogos.pedirConfirmacion.and.returnValue(of(true));
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    usuariosApi.restablecerClave.and.returnValue(of({ username: 'jcondor', clave_temporal: 'Tmp-1234' }));
    montar().componentInstance.restablecerClave(usuario);
    expect(dialogos.abrirDialogo).toHaveBeenCalledWith(DialogoClaveTemporalComponent, {
      username: 'jcondor',
      clave_temporal: 'Tmp-1234',
    });
  });

  it('solo abre la última ficha solicitada aunque la primera llegue tarde', () => {
    const primera = new Subject<UsuarioDetalle>();
    const segunda = { ...usuario, id: 10, username: 'otro', date_joined: '' };
    usuariosApi.obtener.and.returnValues(primera, of(segunda));
    dialogos.abrirDialogo.and.returnValue(of(undefined));
    const pagina = montar().componentInstance;
    pagina.editar(usuario);
    pagina.editar(segunda);
    primera.next({ ...usuario, date_joined: '' });
    expect(dialogos.abrirDialogo).toHaveBeenCalledTimes(1);
    expect(dialogos.abrirDialogo.calls.mostRecent().args[1]).toEqual(
      jasmine.objectContaining({ usuario: segunda }),
    );
  });
  it('crear y editar abren el formulario y recargan al guardar', () => {
    dialogos.abrirDialogo.and.returnValue(of({ ...usuario, date_joined: '' }));
    usuariosApi.obtener.and.returnValue(of({ ...usuario, date_joined: '' }));
    const fixture = montar();
    fixture.componentInstance.crear();
    fixture.componentInstance.editar(usuario);
    expect(dialogos.abrirDialogo).toHaveBeenCalledTimes(2);
    expect(usuariosApi.listar).toHaveBeenCalledTimes(3);
  });
});
