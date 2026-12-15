import {
  ChangeDetectionStrategy,
  Component,
  OnChanges,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';

import { DescargaService } from '@core/http/descarga.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { RELOJ } from '@core/sesion/reloj';
import { Consolidado, Periodo } from '@models/consolidacion.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { SelectorPeriodoComponent } from '@shared/components/selector-periodo/selector-periodo.component';
import { crearPedidoAlServidor } from '@shared/listados/pedido-al-servidor';
import { obtenerMesEnCursoEnLima } from '@shared/utils/fecha-hora';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';
import { ConsolidacionApiService } from '../../data-access/consolidacion-api.service';
import { TablaConsolidadoComponent } from '../../ui/tabla-consolidado/tabla-consolidado.component';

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
export class ConsolidacionPage implements OnChanges {
  private readonly consolidacionApi = inject(ConsolidacionApiService);
  private readonly descarga = inject(DescargaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  /** `?anio=2026` de la URL. No se renombra: Angular lo une por el nombre del parámetro. */
  readonly anio = input<string | undefined>();
  /** `?mes=11` de la URL. No se renombra, por la misma razón. */
  readonly mes = input<string | undefined>();

  // 1. Datos que muestra la pantalla
  /** El mes en curso en la zona de la planta, no en la del equipo (D-F17): el último que se elige. */
  protected readonly mesEnCurso = obtenerMesEnCursoEnLima(inject(RELOJ)()); // { anio: 2026, mes: 12 }
  protected readonly consolidadoDelMes = crearPedidoAlServidor<Consolidado>();
  protected readonly exportando = signal(false);

  // 2. Valores calculados: se vuelven a calcular solos cuando cambia la URL o llega el consolidado
  protected readonly periodoElegido = computed(() =>
    leerPeriodoDeLaUrl(this.anio(), this.mes(), this.mesEnCurso),
  );

  /** «Total al corte de hoy, 04/11/2026», solo en el mes en curso (CA09); si no, `null`. */
  protected readonly textoAlCorte = computed(() => {
    const consolidado = this.consolidadoDelMes.respuesta();
    if (consolidado === null) {
      return null;
    }
    return consolidado.al_corte;
  });

  // 3. Al abrir la pantalla y cada vez que la URL trae otro periodo
  ngOnChanges(): void {
    this.pedirConsolidadoAlServidor();
  }

  // 4. Acciones del usuario, en el orden en que aparecen en pantalla
  /** Exporta el periodo elegido a XLSX y lo guarda en el equipo (HU-M08-02 CA01). */
  protected descargarConsolidadoEnXlsx(): void {
    this.exportando.set(true);
    this.consolidacionApi.exportarConsolidadoEnXlsx(this.periodoElegido()).subscribe({
      next: (archivo) => {
        this.descarga.guardarEnElEquipo(archivo);
        this.exportando.set(false);
      },
      // «No hay ingresos registrados…» llega dentro del Blob y el interceptor lo traduce (CA02).
      error: (error: unknown) => {
        this.notificacion.mostrarRechazo(error);
        this.exportando.set(false);
      },
    });
  }

  /** El periodo elegido pasa a la URL; `ngOnChanges` lo consolida. */
  protected mostrarPeriodo({ anio, mes }: Periodo): void {
    void this.router.navigate([], { queryParams: { anio, mes }, replaceUrl: true });
  }

  // 5. Textos que usa la vista
  /** `['ING-2026-00005', 'ING-2026-00007']` → «ING-2026-00005, ING-2026-00007». */
  protected escribirCodigosEnProceso(consolidado: Consolidado): string {
    return consolidado.en_proceso.codigos.join(', ');
  }

  /** 1 → «1 ingreso anulado excluido»; 2 → «2 ingresos anulados excluidos». */
  protected escribirAnuladosExcluidos(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(
      cantidad,
      'ingreso anulado excluido',
      'ingresos anulados excluidos',
    );
  }

  // 6. Comunicación con el servidor
  /**
   * Pide el total del periodo elegido. El pedido anterior se cancela: una respuesta lenta de otro
   * mes ya no pisa a la nueva (DEF-F003).
   */
  private pedirConsolidadoAlServidor(): void {
    // Mientras llega el mes nuevo no queda el total del anterior: se leería como el del mes elegido.
    this.consolidadoDelMes.respuesta.set(null);
    const pedido = this.consolidacionApi.obtenerConsolidadoDelMes(this.periodoElegido());
    this.consolidadoDelMes.pedir(pedido);
  }
}

/**
 * El periodo que trae la URL (`?anio=&mes=`). Lo que no sea un mes válido cae en `porDefecto`, que
 * es el mes en curso. Ejemplos, con el mes en curso en diciembre de 2026:
 *   ('2026', '10')       → { anio: 2026, mes: 10 }
 *   (undefined, '10')    → { anio: 2026, mes: 12 }
 *   ('2026', '13')       → { anio: 2026, mes: 12 }
 */
export function leerPeriodoDeLaUrl(
  anioDeLaUrl: string | undefined,
  mesDeLaUrl: string | undefined,
  porDefecto: Periodo,
): Periodo {
  const anio = Number(anioDeLaUrl); // '2026' → 2026; undefined → NaN
  const mes = Number(mesDeLaUrl); // '10' → 10; 'abc' → NaN
  const anioValido = Number.isInteger(anio) && anio > 0;
  const mesValido = Number.isInteger(mes) && mes >= 1 && mes <= 12;
  if (anioValido && mesValido) {
    return { anio, mes };
  }
  return porDefecto;
}
