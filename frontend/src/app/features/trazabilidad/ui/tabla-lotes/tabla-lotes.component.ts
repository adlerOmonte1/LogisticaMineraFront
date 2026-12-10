import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';

import { LoteFila, RutaCatalogo } from '@models/lote.model';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { PresentacionEstado, presentarEstadoLote } from '@shared/utils/presentacion-lote';

/**
 * Lotes de proceso como la tabla de la maqueta: el nombre con su código debajo, el mineral, la
 * apertura, los ingresos, las toneladas, la ruta y el estado; toda la fila lleva al detalle
 * (HU-M06-01). Presentacional.
 */
@Component({
  selector: 'app-tabla-lotes',
  standalone: true,
  imports: [MatTableModule, RouterLink, InsigniaEstadoComponent, FechaLimaPipe, ToneladasPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabla-lotes.component.html',
  styles: `
    :host {
      display: block;
      overflow-x: auto;
    }
    .tabla-lotes {
      --mat-table-header-headline-color: var(--label-2);
      --mat-table-header-container-height: 44px;
    }
    .tabla-lotes th {
      font-size: 12.5px;
      font-weight: 600;
      background: var(--surface-2);
      white-space: nowrap;
    }
    .derecha {
      text-align: right;
    }
    .fila {
      cursor: pointer;
    }
    .fila:hover td {
      background: var(--hover);
    }
    .principal {
      padding-top: 10px;
      padding-bottom: 10px;
    }
    .principal__nombre {
      display: block;
      font-weight: 600;
      color: var(--label);
      text-decoration: none;
    }
    .principal__nombre:hover {
      text-decoration: underline;
    }
    .principal__codigo {
      font-size: 12px;
      color: var(--label-3);
    }
  `,
})
export class TablaLotesComponent {
  readonly lotes = input.required<readonly LoteFila[]>();
  readonly rutas = input<readonly RutaCatalogo[]>([]);

  private readonly router = inject(Router);

  protected readonly columnas = ['lote', 'mineral', 'apertura', 'ingresos', 'toneladas', 'ruta', 'estado'];

  private readonly nombresRuta = computed(() => new Map(this.rutas().map((r) => [r.codigo, r.nombre])));

  protected estado(lote: LoteFila): PresentacionEstado {
    return presentarEstadoLote(lote.estado);
  }

  protected nombreRuta(lote: LoteFila): string {
    if (lote.ruta) {
      return this.nombresRuta().get(lote.ruta) ?? lote.ruta;
    }
    // Sin ruta del lote: abierto, aún no se decide; en recorrido puede estar dividido (cada
    // parte con la suya), y el listado no lo dice.
    return lote.estado === 'ABIERTO' ? 'Por definir' : '—';
  }

  protected abrir(lote: LoteFila): void {
    void this.router.navigate(['/lotes', lote.id]);
  }
}
