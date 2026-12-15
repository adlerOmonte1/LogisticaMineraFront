import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { CodigoEtapa, SiguientePaso } from '@models/lote.model';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { TarjetaEtapaComponent } from '@shared/components/tarjeta-etapa/tarjeta-etapa.component';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';
import { EtapaFlujo, FlujoLote, LineaFlujo, TardioFlujo } from '../../domain/flujo-lote';

/**
 * El recorrido del mineral como en la maqueta: la etapa común (todo el lote se seca junto),
 * la división, una tarjeta por parte con una tarjeta por etapa de su ruta, y los ingresos
 * agregados después del secado con su secado propio. Cada etapa dice si está completada,
 * es la siguiente o está pendiente; el botón de registrar aparece solo donde el servidor lo
 * ofrece en `siguientes` (RNF-M06-07). Tras el ensacado, los bigbags de la parte y lo
 * ensacado frente a lo registrado, como estimación (RNF-M06-09). Presentacional.
 */
@Component({
  selector: 'app-flujo-lote',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    MatButtonModule,
    MatIconModule,
    InsigniaEstadoComponent,
    TarjetaEtapaComponent,
    ToneladasPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flujo">
      <section aria-labelledby="titulo-comun">
        <div class="flujo__titulo">
          <h3 id="titulo-comun">Etapa común</h3>
          <span class="flujo__nota">Todo el lote se seca junto</span>
        </div>
        <app-tarjeta-etapa
          [nombre]="flujo().secado.nombre"
          [estado]="flujo().secado.estado"
          [fecha]="flujo().secado.paso?.fecha_hora ?? null"
          [usuario]="flujo().secado.paso?.usuario ?? null"
          [observacion]="flujo().secado.paso?.observacion || null"
          [textoAccion]="accion(flujo().secado)"
          (accionar)="emitir(flujo().secado.siguiente)"
        />
      </section>

      <div class="flujo__division" data-prueba="division">
        @if (flujo().dividido) {
          <app-insignia-estado
            [texto]="'Dividido en ' + flujo().lineas.length + ' partes'"
            tono="informativo"
            icono="call_split"
          />
        } @else {
          <span class="flujo__nota">Después del secado</span>
        }
      </div>

      <div
        class="lineas"
        [class.lineas--dos]="flujo().lineas.length === 2"
        [class.lineas--varias]="flujo().lineas.length > 2"
      >
        @for (linea of flujo().lineas; track linea.clave) {
          <section class="linea" data-prueba="linea" [attr.aria-label]="linea.nombre">
            <ng-container *ngTemplateOutlet="cuerpoLinea; context: { $implicit: linea }" />
          </section>
        }
      </div>

      @if (flujo().tardios.length > 0) {
        <div class="flujo__division">
          <app-insignia-estado texto="Ingresos agregados después del secado" tono="aviso" icono="schedule" />
        </div>
        <div class="tardios">
          @for (tardio of flujo().tardios; track tardio.ingreso.id) {
            <section
              class="linea linea--tardio"
              data-prueba="tardio"
              [attr.aria-label]="tardio.ingreso.codigo"
            >
              <header class="linea__cabecera">
                <div>
                  <h3 class="linea__nombre monoespaciado">{{ tardio.ingreso.codigo }}</h3>
                  <p class="linea__detalle">{{ tardio.ingreso.peso_neto_tn | toneladas }}</p>
                </div>
                <app-insignia-estado
                  [texto]="textoTardio(tardio)"
                  [tono]="tardio.estado === 'completo' ? 'exito' : 'aviso'"
                />
              </header>
              <app-tarjeta-etapa
                nombre="Secado propio"
                [estado]="tardio.secado.estado"
                [fecha]="tardio.secado.paso?.fecha_hora ?? null"
                [usuario]="tardio.secado.paso?.usuario ?? null"
                [observacion]="tardio.secado.paso?.observacion || null"
                [textoAccion]="accion(tardio.secado)"
                (accionar)="emitir(tardio.secado.siguiente)"
              />
              @if (!tardio.secado.paso) {
                <p class="linea__detalle">
                  @if (flujo().dividido) {
                    Al registrar su secado, sus toneladas se reparten entre las
                    {{ flujo().lineas.length }} partes del lote.
                  } @else {
                    Al registrar su secado, sigue la ruta del lote.
                  }
                </p>
              }
              @if (tardio.porciones.length > 0) {
                <div class="lineas" [class.lineas--dos]="tardio.porciones.length > 1">
                  @for (porcion of tardio.porciones; track porcion.clave) {
                    <section class="porcion" [attr.aria-label]="porcion.nombre">
                      <ng-container *ngTemplateOutlet="cuerpoLinea; context: { $implicit: porcion }" />
                    </section>
                  }
                </div>
              }
            </section>
          }
        </div>
      }

      @if (flujo().sueltos.length > 0) {
        <section class="sueltos" aria-label="Otros pasos por registrar">
          @for (paso of flujo().sueltos; track $index) {
            <button
              mat-flat-button
              color="primary"
              type="button"
              data-prueba="siguiente"
              (click)="emitir(paso)"
            >
              {{ textoSuelto(paso) }}
            </button>
          }
        </section>
      }
    </div>

    <ng-template #cuerpoLinea let-linea>
      <header class="linea__cabecera">
        <div>
          <h3 class="linea__nombre" data-prueba="linea-nombre">{{ linea.nombre }}</h3>
          <p class="linea__detalle" data-prueba="linea-detalle">
            {{ linea.detalle }}
            @if (linea.estimacion) {
              <span class="linea__estimacion">(estimación)</span>
            }
          </p>
        </div>
        @if (linea.completa) {
          <app-insignia-estado texto="Ensacado" tono="exito" />
        }
      </header>

      @if (linea.ruta === null) {
        <article
          class="por-definir"
          [class.por-definir--siguiente]="linea.elegirRuta"
          data-prueba="ruta-por-definir"
        >
          <h3>Ruta por definir</h3>
          <p>
            @if (linea.elegirRuta) {
              Elija si este mineral se zarandea, se muele directo o pasa por ambos antes del ensacado.
            } @else {
              Se decide al terminar el secado.
            }
          </p>
          @if (linea.elegirRuta && registrable()) {
            <button
              mat-flat-button
              color="primary"
              type="button"
              data-prueba="siguiente"
              (click)="emitir(linea.elegirRuta)"
            >
              Registrar siguiente paso
            </button>
          }
        </article>
      } @else {
        <div class="etapas" [attr.data-cantidad]="linea.etapas.length">
          @for (etapa of linea.etapas; track etapa.codigo) {
            <app-tarjeta-etapa
              [nombre]="etapa.nombre"
              [estado]="etapa.estado"
              [icono]="icono(etapa.codigo)"
              [fecha]="etapa.paso?.fecha_hora ?? null"
              [usuario]="etapa.paso?.usuario ?? null"
              [observacion]="etapa.paso?.observacion || null"
              [textoAccion]="accion(etapa)"
              (accionar)="emitir(etapa.siguiente)"
            >
              @if (etapa.paso?.horas_molienda; as horas) {
                <p class="horas" data-prueba="horas">
                  <strong>{{ horas }} h</strong> de molienda
                </p>
              }
            </app-tarjeta-etapa>
          }
        </div>
      }

      @if (linea.ensacada && !esPorcion(linea)) {
        <footer class="ensacado" data-prueba="ensacado">
          <span class="ensacado__resumen">
            <mat-icon aria-hidden="true">inventory_2</mat-icon>
            @if (linea.bigbags.cantidad > 0) {
              <span>
                <strong>{{ escribirCantidadDeBigbags(linea.bigbags.cantidad) }}</strong
                >, ≈ {{ linea.bigbags.ensacadoTn | toneladas }} ensacadas
                <span class="linea__estimacion">(estimación)</span>
              </span>
            } @else {
              <span class="linea__detalle">Sin bigbags registrados</span>
            }
          </span>
          @if (puedeAsociar()) {
            <button
              mat-stroked-button
              type="button"
              data-prueba="asociar-bigbags"
              (click)="asociarBigbags.emit(linea.parte)"
            >
              <mat-icon>add</mat-icon>
              Asociar bigbags
            </button>
          }
        </footer>
      }
    </ng-template>
  `,
  styles: `
    .flujo {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .flujo__titulo {
      display: flex;
      align-items: baseline;
      gap: 10px;
      margin-bottom: 8px;
    }
    .flujo__titulo h3 {
      margin: 0;
      font: 600 16px var(--font-d);
    }
    .flujo__nota {
      font-size: 12px;
      color: var(--label-3);
    }
    .flujo__division {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .flujo__division::before,
    .flujo__division::after {
      content: '';
      flex: 1;
      height: 2px;
      background: var(--border);
    }
    .lineas,
    .tardios {
      display: grid;
      gap: 14px;
    }
    .lineas--dos {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .lineas--varias {
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    }
    .linea {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
      padding: 20px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 3px solid var(--purple-b);
      border-radius: 6px;
    }
    .linea--tardio {
      border-top-color: var(--orange-b);
    }
    .porcion {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
      padding: 16px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 6px;
    }
    .linea__cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .linea__nombre {
      margin: 0;
      font: 600 16px var(--font-d);
      letter-spacing: 0.01em;
    }
    .linea__detalle {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--label-2);
    }
    .linea__estimacion {
      color: var(--label-3);
    }
    .etapas {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .etapas[data-cantidad='1'] {
      grid-template-columns: minmax(0, 1fr);
    }
    .etapas[data-cantidad='2'] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .etapas[data-cantidad='3'] {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .lineas--dos .etapas[data-cantidad='3'],
    .lineas--varias .etapas {
      grid-template-columns: minmax(0, 1fr);
    }
    .por-definir {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface);
    }
    .por-definir--siguiente {
      border: 1px solid var(--gold);
      border-top: 3px solid var(--gold);
      background: color-mix(in srgb, var(--gold) 5%, var(--surface));
    }
    .por-definir h3 {
      margin: 0;
      font: 600 16px var(--font-d);
    }
    .por-definir p,
    .horas {
      margin: 0;
      font-size: 13px;
      color: var(--label-2);
    }
    .horas strong {
      color: var(--label);
    }
    .ensacado {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .ensacado__resumen {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
    }
    .ensacado__resumen mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
      color: var(--label-2);
    }
    .sueltos {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    @media (max-width: 1180px) {
      .lineas--dos {
        grid-template-columns: minmax(0, 1fr);
      }
      .etapas {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 760px) {
      .etapas,
      .etapas[data-cantidad] {
        grid-template-columns: minmax(0, 1fr);
      }
      .linea {
        padding: 16px;
      }
    }
  `,
})
export class FlujoLoteComponent {
  readonly flujo = input.required<FlujoLote>();
  /** Muestra los botones de registrar donde el servidor los ofrece. */
  readonly registrable = input(true);
  /** Hay ensacado y el usuario puede asociar bigbags (HU-M06-02 CA13). */
  readonly puedeAsociar = input(false);

  readonly registrar = output<SiguientePaso>();
  readonly asociarBigbags = output<number | null>();

  protected accion(etapa: EtapaFlujo): string | null {
    return etapa.siguiente && this.registrable() ? `Registrar ${etapa.nombre.toLowerCase()}` : null;
  }

  protected emitir(siguiente: SiguientePaso | null): void {
    if (siguiente) {
      this.registrar.emit(siguiente);
    }
  }

  protected icono(codigo: CodigoEtapa): string {
    return codigo === 'ENSACADO' ? 'inventory_2' : 'schedule';
  }

  protected esPorcion(linea: LineaFlujo): boolean {
    return linea.clave.startsWith('tardio-');
  }

  protected textoTardio(tardio: TardioFlujo): string {
    switch (tardio.estado) {
      case 'completo':
        return 'Unificado al lote';
      case 'en-proceso':
        return 'En proceso';
      default:
        return 'Secado pendiente';
    }
  }

  protected textoSuelto(paso: SiguientePaso): string {
    return paso.elegir_ruta
      ? `${paso.carga}: registrar siguiente paso`
      : `${paso.carga}: registrar ${(paso.etapa ?? '').toLowerCase()}`;
  }

  /** 1 → '1 bigbag'; 12 → '12 bigbags'. */
  protected escribirCantidadDeBigbags(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'bigbag', 'bigbags');
  }
}
