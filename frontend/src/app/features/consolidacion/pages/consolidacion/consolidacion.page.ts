import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { Subscription, finalize } from 'rxjs';

import { DescargaService } from '@core/http/descarga.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { RELOJ } from '@core/sesion/reloj';
import { Consolidado, Periodo } from '@models/consolidacion.model';
import { ErrorApi } from '@models/error-api.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { SelectorPeriodoComponent } from '@shared/components/selector-periodo/selector-periodo.component';
import { comoErrorApi } from '@shared/utils/errores';
import { obtenerMesEnCursoEnLima } from '@shared/utils/fecha-hora';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';
import { ConsolidacionApiService } from '../../data-access/consolidacion-api.service';
import { TablaConsolidadoComponent } from '../../ui/tabla-consolidado/tabla-consolidado.component';

/** `?anio=&mes=` de la URL; lo que no sea un mes válido cae en el mes en curso. */
export function leerPeriodo(anio: string | undefined, mes: string | undefined, porDefecto: Periodo): Periodo {
  const a = Number(anio);
  const m = Number(mes);
  return Number.isInteger(a) && Number.isInteger(m) && a > 0 && m >= 1 && m <= 12
    ? { anio: a, mes: m }
    : porDefecto;
}

/**
 * Consolidación mensual (HU-M08-01 y 02; tareas T05 y T06): el total del mes por tipo de mineral,
 * con lo que el servidor avisa —En proceso pendientes del destare, anulados excluidos y «al corte
 * de hoy» en el mes en curso— y la exportación a XLSX. El periodo va en la URL (`?anio=&mes=`),
 * así que un mes se puede enlazar; un periodo futuro forzado así lo rechaza el servidor con su
 * mensaje (CA04). El cliente no suma: muestra el cálculo del servidor.
 */
@Component({
  selector: 'app-consolidacion',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    AvisoErrorComponent,
    EncabezadoPaginaComponent,
    EstadoVacioComponent,
    SelectorPeriodoComponent,
    TablaConsolidadoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './consolidacion.page.html',
  styleUrl: './consolidacion.page.scss',
})
export class ConsolidacionPage {
  readonly anio = input<string | undefined>();
  readonly mes = input<string | undefined>();

  private readonly api = inject(ConsolidacionApiService);
  private readonly descarga = inject(DescargaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  /** El mes en curso en la zona de la planta, no en la del equipo (D-F17). */
  protected readonly limite = obtenerMesEnCursoEnLima(inject(RELOJ)());
  protected readonly periodo = computed(() => leerPeriodo(this.anio(), this.mes(), this.limite));

  protected readonly datos = signal<Consolidado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorApi | null>(null);
  protected readonly exportando = signal(false);

  /** El pedido del mes que todavía no respondió: se cancela al pedir otro mes y al cerrar. */
  private pedidoEnCurso: Subscription | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelarPedidoEnCurso());
    effect(() => {
      const periodo = this.periodo();
      untracked(() => this.cargar(periodo));
    });
  }

  /** El periodo elegido pasa a la URL; el `effect` lo consolida. */
  protected cambiarPeriodo({ anio, mes }: Periodo): void {
    void this.router.navigate([], { queryParams: { anio, mes }, replaceUrl: true });
  }

  protected exportar(): void {
    this.exportando.set(true);
    this.api
      .exportar(this.periodo())
      .pipe(finalize(() => this.exportando.set(false)))
      .subscribe({
        next: (archivo) => this.descarga.guardarEnElEquipo(archivo),
        // «No hay ingresos registrados…» llega dentro del Blob y el interceptor lo traduce (CA02).
        error: (error: unknown) => this.notificacion.mostrarRechazo(error),
      });
  }

  private cargar(periodo: Periodo): void {
    // Sin cancelar, la respuesta lenta de un mes anterior llegaba después y lo pisaba (DEF-F003).
    this.cancelarPedidoEnCurso();
    this.cargando.set(true);
    this.error.set(null);
    this.datos.set(null);
    this.pedidoEnCurso = this.api.mensual(periodo).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.error.set(comoErrorApi(error));
        this.cargando.set(false);
      },
    });
  }

  private cancelarPedidoEnCurso(): void {
    if (this.pedidoEnCurso !== null) {
      this.pedidoEnCurso.unsubscribe();
      this.pedidoEnCurso = null;
    }
  }

  /** 1 → '1 ingreso anulado excluido'; 2 → '2 ingresos anulados excluidos'. */
  protected escribirAnuladosExcluidos(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(
      cantidad,
      'ingreso anulado excluido',
      'ingresos anulados excluidos',
    );
  }
}
