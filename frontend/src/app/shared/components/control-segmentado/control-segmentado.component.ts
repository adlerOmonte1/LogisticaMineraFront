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
  template: `
    <div class="segmentos" role="tablist" [attr.aria-label]="etiqueta()">
      @for (opcion of opciones(); track opcion.valor) {
        <button
          type="button"
          role="tab"
          class="segmentos__opcion"
          [class.segmentos__opcion--activa]="opcion.valor === valor()"
          [attr.aria-selected]="opcion.valor === valor()"
          [attr.data-prueba]="'segmento-' + (opcion.valor ?? 'todos')"
          (click)="cambio.emit(opcion.valor)"
        >
          {{ opcion.texto }}
          @if (opcion.cantidad !== null && opcion.cantidad !== undefined) {
            <span class="segmentos__cantidad">{{ opcion.cantidad }}</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 100%;
    }
    .segmentos {
      display: inline-flex;
      max-width: 100%;
      overflow-x: auto;
      border: 1px solid var(--stroke);
      border-radius: 4px;
      background: var(--surface);
      scrollbar-width: none;
    }
    .segmentos::-webkit-scrollbar {
      display: none;
    }
    .segmentos__opcion {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 15px;
      border: 0;
      border-right: 1px solid var(--stroke);
      background: none;
      font: 500 13.5px var(--font);
      color: var(--label-2);
      white-space: nowrap;
      cursor: pointer;
    }
    .segmentos__opcion:last-child {
      border-right: 0;
    }
    .segmentos__opcion:hover {
      background: var(--hover);
      color: var(--label);
    }
    .segmentos__opcion--activa,
    .segmentos__opcion--activa:hover {
      background: var(--ink);
      color: #fff;
      font-weight: 600;
    }
    .segmentos__cantidad {
      min-width: 18px;
      padding: 0 5px;
      border-radius: 3px;
      font-size: 11.5px;
      font-weight: 700;
      line-height: 18px;
      text-align: center;
      background: var(--fill-2);
      color: var(--label-2);
    }
    .segmentos__opcion--activa .segmentos__cantidad {
      background: var(--gold);
      color: var(--ink);
    }
    .segmentos__opcion:focus-visible {
      outline: 2px solid var(--gold);
      outline-offset: -2px;
    }
  `,
})
export class ControlSegmentadoComponent<T> {
  readonly opciones = input.required<readonly OpcionSegmento<T>[]>();
  readonly valor = input.required<T>();
  readonly etiqueta = input('Filtro');

  readonly cambio = output<T>();
}
