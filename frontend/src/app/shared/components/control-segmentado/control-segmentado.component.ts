import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface OpcionSegmento<T> {
  valor: T;
  texto: string;
  /** Cantidad opcional que se muestra junto al texto: «En proceso (3)». */
  cantidad?: number | null;
}

/**
 * Control segmentado de la maqueta (`.seg`): opciones excluyentes en una sola pieza, la elegida
 * en tinta. Para filtros de pocas opciones, como el estado; se lee y se toca mejor que una
 * lista desplegable. Presentacional.
 */
@Component({
  selector: 'app-control-segmentado',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './control-segmentado.component.html',
  styleUrl: './control-segmentado.component.scss',
})
export class ControlSegmentadoComponent<T> {
  readonly opciones = input.required<readonly OpcionSegmento<T>[]>();
  readonly valor = input.required<T>();
  readonly etiqueta = input('Filtro');

  readonly cambio = output<T>();
}
