import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Barra de filtros única del sistema, como la de la maqueta: arriba, el control segmentado
 * (`[segmentos]`) y «Limpiar filtros» con cuántos hay activos; debajo, los campos en una
 * cuadrícula ordenada, cada uno con su etiqueta encima (`.campo-filtro`, `.entrada` en el tema).
 * Así todos los listados filtran igual (RNF de usabilidad, SUS). Presentacional.
 */
@Component({
  selector: 'app-barra-filtros',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="barra" aria-label="Filtros">
      <div class="barra__superior">
        <ng-content select="[segmentos]" />
        <button type="button" class="barra__limpiar" data-prueba="limpiar" (click)="limpiar.emit()">
          <mat-icon aria-hidden="true">filter_alt_off</mat-icon>
          Limpiar filtros
          @if (activos() > 0) {
            <span class="barra__activos" data-prueba="filtros-activos">{{ activos() }}</span>
          }
        </button>
      </div>
      <div class="barra__campos" [style.--columnas]="columnas()">
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    .barra {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .barra__superior {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .barra__limpiar {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: auto;
      height: 34px;
      padding: 0 10px;
      border: 0;
      border-radius: 4px;
      background: none;
      font: 600 13.5px var(--font);
      color: var(--link);
      cursor: pointer;
    }
    .barra__limpiar:hover {
      background: var(--accent-tint);
    }
    .barra__limpiar mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .barra__activos {
      min-width: 18px;
      padding: 0 5px;
      border-radius: 3px;
      font-size: 11.5px;
      line-height: 18px;
      text-align: center;
      background: var(--gold);
      color: var(--ink);
    }
    .barra__campos {
      display: grid;
      grid-template-columns: repeat(var(--columnas, 5), minmax(0, 1fr));
      gap: 12px 16px;
      align-items: end;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface);
    }
    @media (max-width: 1100px) {
      .barra__campos {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 760px) {
      .barra__campos {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class BarraFiltrosComponent {
  /** Cuántos filtros hay aplicados, para decirlo junto a «Limpiar filtros». */
  readonly activos = input(0);
  /** Columnas de la cuadrícula en pantalla ancha. */
  readonly columnas = input(5);

  readonly limpiar = output<void>();
}
