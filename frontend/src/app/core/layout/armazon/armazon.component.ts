import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDrawerMode, MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';

import { AutorizacionService } from '../../autorizacion/autorizacion.service';
import { ConectividadService } from '../../conectividad/conectividad.service';
import { AutenticacionService, RUTA_CAMBIO_CLAVE } from '../../sesion/autenticacion.service';
import { SesionService } from '../../sesion/sesion.service';
import { BarraInferiorComponent } from '../barra-inferior/barra-inferior.component';
import { BusquedaCabeceraComponent } from '../busqueda-cabecera/busqueda-cabecera.component';
import { CampanaAvisosComponent } from '../campana-avisos/campana-avisos.component';
import { FranjaConexionComponent } from '../franja-conexion/franja-conexion.component';
import { MenuLateralComponent } from '../menu-lateral/menu-lateral.component';
import { MenuUsuarioComponent } from '../menu-usuario/menu-usuario.component';
import {
  NAVEGACION,
  agruparPorSeccion,
  elegirEntradasDeLaBarraInferior,
  filtrarEntradasPermitidas,
  obtenerAccionPrincipalPermitida,
} from '../navegacion';

/**
 * Hasta este ancho la pantalla es de teléfono: el menú lateral se oculta (se abre con su botón) y
 * aparece la barra inferior. Es el ancho del mixin `telefono` de `src/styles/_puntos-de-corte.scss`:
 * si cambia allí, cambia aquí. Entre 760 y 1100 px el menú es un riel de íconos, y eso lo resuelve
 * solo el CSS.
 */
const CONSULTA_DEL_TELEFONO = '(max-width: 760px)';

/**
 * Armazón de toda pantalla con sesión. Construye el menú con el rol de la sesión
 * (HU-M01-03 CA01) y lo oculta mientras la contraseña temporal esté pendiente (CA09).
 */
@Component({
  selector: 'app-armazon',
  standalone: true,
  imports: [
    RouterOutlet,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MenuLateralComponent,
    MenuUsuarioComponent,
    BarraInferiorComponent,
    BusquedaCabeceraComponent,
    CampanaAvisosComponent,
    FranjaConexionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './armazon.component.html',
  styleUrl: './armazon.component.scss',
})
export class ArmazonComponent {
  private readonly sesion = inject(SesionService);
  private readonly autorizacion = inject(AutorizacionService);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly router = inject(Router);
  private readonly menuLateral = viewChild(MatSidenav);

  // 1. Datos que muestra la pantalla
  protected readonly usuario = this.sesion.usuario;
  protected readonly enLinea = inject(ConectividadService).enLinea;
  /**
   * Si la pantalla es de teléfono. El ancho cambia sin que nadie toque la aplicación (se gira el
   * teléfono, se achica la ventana) y `BreakpointObserver` lo avisa como observable: `toSignal` lo
   * convierte en un dato de la pantalla, que se actualiza solo.
   */
  protected readonly esTelefono = toSignal(
    inject(BreakpointObserver)
      .observe(CONSULTA_DEL_TELEFONO)
      .pipe(map((estado) => estado.matches)),
    { initialValue: false },
  );

  // 2. Valores calculados: se vuelven a calcular solos cuando cambian sus datos
  /** Con la contraseña temporal pendiente no hay menú, búsqueda ni avisos (HU-M01-01 CA09). */
  protected readonly mostrarNavegacion = computed(() => !this.sesion.debeCambiarClave());
  /** El botón del menú y la barra inferior: solo en el teléfono, y solo si hay navegación. */
  protected readonly mostrarNavegacionDelTelefono = computed(
    () => this.mostrarNavegacion() && this.esTelefono(),
  );
  private readonly entradasPermitidas = computed(() =>
    filtrarEntradasPermitidas(NAVEGACION, (permiso) => this.autorizacion.puede(permiso)),
  );
  protected readonly gruposDelMenu = computed(() => agruparPorSeccion(this.entradasPermitidas()));
  protected readonly entradasDeLaBarraInferior = computed(() =>
    elegirEntradasDeLaBarraInferior(this.entradasPermitidas()),
  );
  protected readonly accionPrincipal = computed(() =>
    obtenerAccionPrincipalPermitida((permiso) => this.autorizacion.puede(permiso)),
  );
  /** En el teléfono el menú flota sobre la pantalla; en tableta y escritorio queda fijo al lado. */
  protected readonly modoDelMenuLateral = computed<MatDrawerMode>(() => {
    if (this.esTelefono()) {
      return 'over';
    }
    return 'side';
  });
  /** Fijo al lado, el menú está siempre abierto; en el teléfono empieza cerrado. */
  protected readonly menuLateralAbierto = computed(() => !this.esTelefono());

  // 4. Acciones del usuario, en el orden en que aparecen en pantalla
  abrirOCerrarMenuLateral(): void {
    void this.menuLateral()?.toggle();
  }

  /** Al elegir una entrada en el teléfono, el menú se cierra para dejar ver la pantalla. */
  cerrarMenuLateralEnElTelefono(): void {
    if (this.esTelefono()) {
      void this.menuLateral()?.close();
    }
  }

  irACambioDeClave(): void {
    void this.router.navigateByUrl(RUTA_CAMBIO_CLAVE);
  }

  cerrarSesion(): void {
    this.autenticacion.cerrarSesion().subscribe();
  }
}
