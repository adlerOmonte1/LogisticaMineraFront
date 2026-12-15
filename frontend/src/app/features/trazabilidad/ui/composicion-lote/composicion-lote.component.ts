import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ComposicionMineral, IngresoDeComposicion, Lote } from '@models/lote.model';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';

/**
 * Composición del lote como la tabla de la maqueta: una fila de grupo por tipo de mineral con
 * su cantidad y su subtotal, debajo sus ingresos (código, fecha del pesaje, peso neto) y al pie
 * el total del lote (HU-M06-01 CA04, CA12, CA13, CA16, CA17, CA21). Los tardíos, el secado
 * propio, el «Otro mineral» con su autorización y los anulados se señalan con texto. Con
 * `editable`, cada ingreso se puede retirar y cada mineral quitar; quitar un mineral con
 * ingresos lo rechaza el servidor con su mensaje (CA19). Presentacional.
 */
@Component({
  selector: 'app-composicion-lote',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    EstadoVacioComponent,
    FechaLimaPipe,
    InsigniaEstadoComponent,
    ToneladasPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cabecera">
      <h2 id="titulo-composicion" class="titulo">Composición del lote</h2>
      <span class="resumen">
        {{ escribirCantidadDeIngresos(total().ingresos) }}
        @if (composicion().length > 1) {
          de {{ composicion().length }} tipos de mineral
        }
      </span>
    </div>

    @if (sinIngresos()) {
      <section class="tarjeta" aria-labelledby="titulo-composicion">
        <app-estado-vacio icono="move_to_inbox" mensaje="El lote no tiene ingresos asignados">
          <p class="vacio-detalle">
            Agregue ingresos registrados de {{ mineralPrincipal() }}
            antes de iniciar su recorrido.
          </p>
          @if (editable()) {
            <button mat-flat-button color="primary" type="button" (click)="agregar.emit()">
              <mat-icon>add</mat-icon>
              Agregar ingresos
            </button>
          }
        </app-estado-vacio>
      </section>
    } @else {
      <section class="tarjeta tarjeta--plana" aria-labelledby="titulo-composicion">
        <div class="desplazable">
          <table class="tabla-lote">
            <thead>
              <tr>
                <th scope="col">Ingreso</th>
                <th scope="col">Fecha del pesaje</th>
                <th scope="col" class="derecha">Peso neto</th>
                @if (editable()) {
                  <th scope="col"><span class="cdk-visually-hidden">Acciones</span></th>
                }
              </tr>
            </thead>
            @for (grupo of composicion(); track grupo.tipo_mineral.id) {
              <tbody data-prueba="grupo-mineral">
                <tr class="grupo">
                  <td colspan="2">
                    <div class="grupo__titulo">
                      <strong data-prueba="mineral">{{ grupo.tipo_mineral.nombre }}</strong>
                      <span class="resumen" data-prueba="resumen-mineral">
                        {{ escribirCantidadDeIngresos(grupo.cantidad) }} ·
                        {{ grupo.toneladas | toneladas }}
                      </span>
                      @if (grupo.otro_mineral) {
                        <app-insignia-estado texto="Otro mineral" tono="aviso" icono="add_circle_outline" />
                      }
                    </div>
                    @if (grupo.autorizacion) {
                      <p class="autorizacion" data-prueba="autorizacion">
                        Autorización: {{ grupo.autorizacion }}
                      </p>
                    }
                  </td>
                  <td class="derecha monoespaciado">
                    <strong>{{ grupo.toneladas | toneladas }}</strong>
                  </td>
                  @if (editable()) {
                    <td class="accion">
                      <button
                        mat-stroked-button
                        type="button"
                        class="peligro"
                        data-prueba="quitar-mineral"
                        [attr.aria-label]="'Quitar el mineral ' + grupo.tipo_mineral.nombre"
                        (click)="quitarMineral.emit(grupo)"
                      >
                        Quitar
                      </button>
                    </td>
                  }
                </tr>
                @for (ingreso of grupo.ingresos; track ingreso.id) {
                  <tr class="fila" [class.fila--anulada]="ingreso.estado === 'ANULADO'" data-prueba="ingreso">
                    <td class="principal" data-etiqueta="Ingreso">
                      <a
                        class="monoespaciado"
                        [routerLink]="['/consulta/ingresos', ingreso.id]"
                        data-prueba="codigo"
                        >{{ ingreso.codigo }}</a
                      >
                      @if (ingreso.secado_propio) {
                        <app-insignia-estado texto="Tardío · secado propio" tono="aviso" />
                      } @else if (ingreso.tardio) {
                        <app-insignia-estado texto="Tardío" tono="aviso" />
                      }
                      @if (ingreso.estado === 'ANULADO') {
                        <app-insignia-estado texto="Anulado" tono="error" />
                      }
                    </td>
                    <td class="monoespaciado" data-etiqueta="Fecha del pesaje">
                      {{ ingreso.fecha_hora_pesaje | fechaLima }}
                    </td>
                    <td class="derecha monoespaciado" data-etiqueta="Peso neto">
                      {{ ingreso.peso_neto_tn | toneladas }}
                    </td>
                    @if (editable()) {
                      <td class="accion">
                        <button
                          mat-stroked-button
                          type="button"
                          class="peligro"
                          data-prueba="retirar"
                          [attr.aria-label]="'Retirar el ingreso ' + ingreso.codigo"
                          (click)="retirar.emit(ingreso)"
                        >
                          Retirar
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="editable() ? 4 : 3" class="vacio" data-prueba="grupo-vacio">
                      Sin ingresos de este mineral todavía.
                    </td>
                  </tr>
                }
              </tbody>
            }
            <tfoot>
              <tr data-prueba="total">
                <td colspan="2">Total del lote · {{ escribirIngresosRegistrados(total().ingresos) }}</td>
                <td class="derecha monoespaciado">{{ total().toneladas | toneladas }}</td>
                @if (editable()) {
                  <td></td>
                }
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    }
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
    .resumen {
      font-size: 13px;
      color: var(--label-2);
    }
    .vacio-detalle {
      margin: 0;
      max-width: 46ch;
      font-size: 14px;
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
      vertical-align: middle;
      border-bottom: 1px solid var(--sep);
    }
    th:first-child,
    td:first-child {
      padding-left: 20px;
    }
    .derecha {
      text-align: right;
    }
    .grupo td {
      background: var(--surface-2);
      border-top: 1px solid var(--sep);
    }
    .grupo__titulo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
    }
    .autorizacion {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--label-2);
    }
    .principal {
      font-weight: 600;
    }
    .principal app-insignia-estado {
      margin-left: 6px;
    }
    .fila:hover td {
      background: var(--hover);
    }
    .fila--anulada td {
      color: var(--label-3);
    }
    .accion {
      width: 1%;
      text-align: right;
      white-space: nowrap;
    }
    .peligro {
      color: var(--red);
      border-color: color-mix(in srgb, var(--red) 45%, var(--stroke));
    }
    .vacio {
      font-size: 13px;
      color: var(--label-2);
    }
    tfoot td {
      font-weight: 600;
      background: var(--surface-2);
      border-top: 1px solid var(--border);
      border-bottom: 0;
    }
    @media (max-width: 760px) {
      thead {
        display: none;
      }
      table,
      tbody,
      tfoot,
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
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 3px 0;
        border: 0;
        text-align: right;
        background: none;
      }
      td[data-etiqueta]::before {
        content: attr(data-etiqueta);
        font-size: 13px;
        font-weight: 400;
        color: var(--label-3);
      }
      .principal {
        font-size: 16px;
      }
      tr {
        position: relative;
      }
      .grupo,
      tfoot tr {
        background: var(--surface-2);
      }
      .grupo td,
      tfoot td {
        border: 0;
        background: none;
      }
      .grupo td:first-child {
        display: block;
        min-height: var(--altura-toque);
        padding-right: 90px;
        text-align: left;
      }
      tfoot td:first-child {
        text-align: left;
      }
      .accion {
        position: absolute;
        top: 8px;
        right: 12px;
        width: auto;
        padding: 0;
      }
      .accion:empty,
      tfoot td:empty {
        display: none;
      }
      td.principal {
        min-height: var(--altura-toque);
        justify-content: flex-start;
        flex-wrap: wrap;
        padding-right: 100px;
        text-align: left;
      }
      td.principal::before {
        content: none;
      }
    }
  `,
})
export class ComposicionLoteComponent {
  readonly composicion = input.required<readonly ComposicionMineral[]>();
  readonly total = input.required<Lote['total']>();
  /** Gestión de un lote no cerrado: ofrece retirar y quitar. */
  readonly editable = input(false);

  readonly retirar = output<IngresoDeComposicion>();
  readonly quitarMineral = output<ComposicionMineral>();
  readonly agregar = output<void>();

  protected readonly mineralPrincipal = computed(
    () => this.composicion().at(0)?.tipo_mineral.nombre ?? 'su mineral',
  );

  /** Un solo mineral y ningún ingreso: se invita a agregar (maqueta). */
  protected readonly sinIngresos = computed(
    () => this.composicion().length <= 1 && this.composicion().every((g) => g.ingresos.length === 0),
  );

  /** 1 → '1 ingreso'; 5 → '5 ingresos'. */
  protected escribirCantidadDeIngresos(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'ingreso', 'ingresos');
  }

  /** 1 → '1 ingreso registrado'; 5 → '5 ingresos registrados'. */
  protected escribirIngresosRegistrados(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'ingreso registrado', 'ingresos registrados');
  }
}
