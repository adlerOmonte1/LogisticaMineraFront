import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTableModule } from '@angular/material/table';

import { Consolidado } from '@models/consolidacion.model';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';

/**
 * Total del mes por tipo de mineral: ingresos, toneladas netas y participación, con la fila de
 * total (HU-M08-01 CA01). Las mismas columnas que el archivo exportado, en el mismo orden, para
 * que se comparen fila por fila (HU-M08-02 CA03). Las cifras son las del servidor: aquí no se
 * suma ni se redondea nada. Presentacional.
 */
@Component({
  selector: 'app-tabla-consolidado',
  standalone: true,
  imports: [MatTableModule, ToneladasPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabla-consolidado.component.html',
  styleUrl: './tabla-consolidado.component.scss',
})
export class TablaConsolidadoComponent {
  readonly consolidado = input.required<Consolidado>();

  /** Las columnas en el orden del archivo exportado (HU-M08-02 CA03). */
  protected readonly columnas: readonly string[] = [
    'codigo',
    'nombre',
    'ingresos',
    'toneladas',
    'participacion',
  ];
}
