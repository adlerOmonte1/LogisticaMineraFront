import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ParteLote, RegistroBigbags } from '@models/lote.model';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';

interface FilaBigbags {
  registro: RegistroBigbags;
  parte: string;
  totalTn: number;
}

/**
 * Bigbags asociados al ensacado, como la tabla de la maqueta: de qué parte, si el peso lo
 * calculó el sistema o se recalculó, la cantidad, el peso aproximado de cada uno y el total
 * aproximado. Todo peso de bigbag es estimación y así se dice (HU-M06-02 CA11, RNF-M06-09).
 * Presentacional.
 */
@Component({
  selector: 'app-bigbags-lote',
  standalone: true,
  imports: [FechaLimaPipe, InsigniaEstadoComponent, ToneladasPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cabecera">
      <h2 id="titulo-bigbags" class="titulo">Bigbags</h2>
      <span class="resumen" data-prueba="total-bigbags">{{ cantidad() }} en total</span>
    </div>
    <section class="tarjeta tarjeta--plana" aria-labelledby="titulo-bigbags">
      <div class="desplazable">
        <table class="tabla-lote">
          <thead>
            <tr>
              <th scope="col">Parte</th>
              <th scope="col">Cálculo</th>
              <th scope="col" class="derecha">Cantidad</th>
              <th scope="col" class="derecha">Peso aprox. c/u</th>
              <th scope="col" class="derecha">Total aprox.</th>
              <th scope="col">Registro</th>
            </tr>
          </thead>
          <tbody>
            @for (fila of filas(); track fila.registro.id) {
              <tr data-prueba="bigbags">
                <td class="principal">{{ fila.parte }}</td>
                <td data-etiqueta="Cálculo">
                  @if (fila.registro.recalculado) {
                    <app-insignia-estado texto="Recalculado" tono="aviso" />
                  } @else {
                    <app-insignia-estado texto="Calculado por el sistema" tono="neutro" icono="calculate" />
                  }
                </td>
                <td class="derecha" data-etiqueta="Cantidad">{{ fila.registro.cantidad }}</td>
                <td class="derecha monoespaciado" data-etiqueta="Peso c/u" data-prueba="peso-bigbag">
                  ≈ {{ fila.registro.peso_aproximado_tn | toneladas }}
                </td>
                <td class="derecha monoespaciado" data-etiqueta="Total">≈ {{ fila.totalTn | toneladas }}</td>
                <td class="monoespaciado" data-etiqueta="Registro">
                  {{ fila.registro.fecha_hora | fechaLima }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="nota">Los pesos de los bigbags son estimaciones: nunca se suman al total registrado.</p>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .cabecera {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .titulo {
      margin: 0;
      font: 600 19px/1.25 var(--font-d);
    }
    .resumen,
    .nota {
      font-size: 13px;
      color: var(--label-2);
    }
    .nota {
      margin: 0;
      padding: 10px 20px;
      border-top: 1px solid var(--sep);
    }
    .desplazable {
      overflow-x: auto;
    }
    .tabla-lote {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      padding: 11px 16px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--label-2);
      text-align: left;
      white-space: nowrap;
      background: var(--surface-2);
      border-bottom: 1px solid var(--border);
    }
    td {
      padding: 12px 16px;
      font-size: 14px;
      white-space: nowrap;
      border-bottom: 1px solid var(--sep);
    }
    th:first-child,
    td:first-child {
      padding-left: 20px;
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    .derecha {
      text-align: right;
    }
    .principal {
      font-weight: 600;
    }
    @media (max-width: 760px) {
      thead {
        display: none;
      }
      table,
      tbody,
      tr,
      td {
        display: block;
        width: 100%;
        box-sizing: border-box;
      }
      tr {
        padding: 10px 16px;
        border-bottom: 1px solid var(--sep);
      }
      td,
      td:first-child {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 3px 0;
        border: 0;
        text-align: right;
      }
      td[data-etiqueta]::before {
        content: attr(data-etiqueta);
        font-size: 13px;
        color: var(--label-3);
      }
    }
  `,
})
export class BigbagsLoteComponent {
  readonly bigbags = input.required<readonly RegistroBigbags[]>();
  readonly partes = input<readonly ParteLote[]>([]);
  /** Nombre de la línea cuando el lote no está dividido. */
  readonly nombreLote = input('Lote completo');

  protected readonly cantidad = computed(() => this.bigbags().reduce((s, b) => s + b.cantidad, 0));

  protected readonly filas = computed<FilaBigbags[]>(() => {
    const nombres = new Map(this.partes().map((p) => [p.id, p.nombre]));
    return this.bigbags().map((registro) => ({
      registro,
      parte: registro.parte === null ? this.nombreLote() : (nombres.get(registro.parte) ?? 'Parte'),
      totalTn: registro.cantidad * Number(registro.peso_aproximado_tn),
    }));
  });
}
