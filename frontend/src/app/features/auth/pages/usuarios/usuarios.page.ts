import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Observable, filter, switchMap } from 'rxjs';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { ETIQUETA_ROL, ROLES, Rol } from '@models/rol.model';
import { ClaveTemporal, FiltroUsuarios, UsuarioDetalle, UsuarioResumen } from '@models/usuario.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { MarcoListadoComponent } from '@shared/components/marco-listado/marco-listado.component';
import { crearListadoPaginado } from '@shared/listados/listado-paginado';
import { crearPedidoAlServidor } from '@shared/listados/pedido-al-servidor';
import { cambiosRespectoDe } from '@shared/utils/cambios';
import { UsuariosApiService } from '../../data-access/usuarios-api.service';
import { DialogoClaveTemporalComponent } from '../../ui/dialogo-clave-temporal.component';
import { DatosDialogoUsuario, DialogoUsuarioComponent } from '../../ui/dialogo-usuario.component';
import { ValorFormularioUsuario } from '../../ui/formulario-usuario/formulario-usuario.component';
import { TablaUsuariosComponent } from '../../ui/tabla-usuarios/tabla-usuarios.component';

/** Gestión de usuarios del Administrador (HU-M01-02, HU-M01-03). */
@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
    AvisoErrorComponent,
    MarcoListadoComponent,
    TablaUsuariosComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.page.html',
})
export class UsuariosPage implements OnInit {
  private readonly usuariosApi = inject(UsuariosApiService);
  private readonly dialogos = inject(DialogosService);
  private readonly notificacion = inject(NotificacionService);

  // 1. Datos que muestra la pantalla
  protected readonly detalleParaEditar = crearPedidoAlServidor<UsuarioDetalle>();
  protected readonly roles = ROLES;
  protected readonly etiquetaRol = ETIQUETA_ROL;
  protected readonly listado = crearListadoPaginado<UsuarioResumen, FiltroUsuarios>(
    (filtro, pagina) => this.usuariosApi.listarUsuariosConFiltro(filtro, pagina),
    { rol: null, incluir_inactivos: false },
  );

  // 3. Al abrir la pantalla
  ngOnInit(): void {
    this.listado.pedirPaginaAlServidor();
  }

  // 4. Acciones del usuario
  filtrarPorRol(rol: Rol | null): void {
    this.listado.filtrar({ rol });
  }

  /** Al activar el control, incluye también las cuentas inactivas. */
  mostrarUsuariosInactivos(incluir: boolean): void {
    this.listado.filtrar({ incluir_inactivos: incluir });
  }

  /** Si la ficha de jcondor sigue cargando, la cancela al abrir Nuevo usuario. */
  abrirDialogoDeUsuarioNuevo(): void {
    this.detalleParaEditar.cancelar();
    this.detalleParaEditar.error.set(null);
    // 6. Diálogos y comunicación con el servidor
    this.abrirDialogoDelFormularioDeUsuario({
      titulo: 'Nuevo usuario',
      usuario: null,
      guardar: ({ password, ...camposUsuario }) =>
        this.usuariosApi.registrarUsuarioNuevo({ ...camposUsuario, password: password ?? '' }),
    });
  }

  /** Para el usuario 9, abre el diálogo cuando llega su ficha. */
  abrirDialogoDeEdicionDelUsuario({ id }: UsuarioResumen): void {
    this.detalleParaEditar.pedir(this.usuariosApi.obtenerDetalleDelUsuario(id), (usuario) =>
      this.abrirDialogoDelFormularioDeUsuario({
        titulo: `Editar a ${usuario.username}`,
        usuario,
        guardar: (camposEditados) =>
          this.usuariosApi.actualizarDatosDelUsuario(
            id,
            cambiosRespectoDe<ValorFormularioUsuario>(usuario, camposEditados),
          ),
      }),
    );
  }

  /** Para jcondor, pide confirmación antes de desactivar su cuenta. */
  pedirConfirmacionYDesactivarUsuario(usuario: UsuarioResumen): void {
    this.confirmarYEnviarAccionAlServidor(
      `¿Desactivar a ${usuario.username}?`,
      'No podrá iniciar sesión. Sus registros y su historial se conservan.',
      'Desactivar',
      () => this.usuariosApi.desactivarUsuario(usuario.id),
    );
  }

  /** Para jcondor, pide confirmación antes de recuperar el acceso. */
  pedirConfirmacionYReactivarUsuario(usuario: UsuarioResumen): void {
    this.confirmarYEnviarAccionAlServidor(
      `¿Reactivar a ${usuario.username}?`,
      'Recupera el acceso con su mismo rol.',
      'Reactivar',
      () => this.usuariosApi.reactivarUsuario(usuario.id),
    );
  }

  /** Para jcondor, muestra la clave temporal cuando el servidor la devuelve. */
  pedirConfirmacionYRestablecerClaveDelUsuario(usuario: UsuarioResumen): void {
    this.dialogos
      .pedirConfirmacion({
        titulo: `¿Restablecer la contraseña de ${usuario.username}?`,
        mensaje: 'Se genera una contraseña temporal que deberá cambiar al iniciar sesión.',
        textoConfirmar: 'Restablecer',
        advertencia: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.usuariosApi.restablecerClaveTemporalDelUsuario(usuario.id)),
        switchMap((clave) =>
          this.dialogos.abrirDialogo<DialogoClaveTemporalComponent, ClaveTemporal, void>(
            DialogoClaveTemporalComponent,
            clave,
          ),
        ),
      )
      .subscribe({ error: (error: unknown) => this.notificacion.mostrarRechazo(error) });
  }

  /** Tras guardar a jcondor, vuelve a pedir la página actual. */
  private abrirDialogoDelFormularioDeUsuario(datosDelDialogo: DatosDialogoUsuario): void {
    this.dialogos
      .abrirDialogo<DialogoUsuarioComponent, DatosDialogoUsuario, UsuarioDetalle>(
        DialogoUsuarioComponent,
        datosDelDialogo,
      )
      .pipe(filter(Boolean))
      .subscribe(() => this.listado.pedirPaginaAlServidor());
  }

  /** Si se cancela Desactivar, omite el pedido al servidor. */
  private confirmarYEnviarAccionAlServidor(
    titulo: string,
    mensaje: string,
    textoConfirmar: string,
    enviarAccionAlServidor: () => Observable<{ mensaje?: string | null }>,
  ): void {
    this.dialogos
      .pedirConfirmacion({ titulo, mensaje, textoConfirmar, advertencia: true })
      .pipe(
        filter(Boolean),
        switchMap(() => enviarAccionAlServidor()),
      )
      .subscribe({
        next: (respuesta) => {
          if (respuesta.mensaje) {
            this.notificacion.mostrarExito(respuesta.mensaje);
          }
          this.listado.pedirPaginaAlServidor();
        },
        error: (error: unknown) => this.notificacion.mostrarRechazo(error),
      });
  }
}
