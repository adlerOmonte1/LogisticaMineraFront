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
  templateUrl: './barra-filtros.component.html',
  styleUrl: './barra-filtros.component.scss',
})
export class BarraFiltrosComponent {
  /** Cuántos filtros hay aplicados, para decirlo junto a «Limpiar filtros». */
  readonly activos = input(0);
  /** Columnas de la cuadrícula en pantalla ancha. */
  readonly columnas = input(5);

  readonly limpiar = output<void>();
}
