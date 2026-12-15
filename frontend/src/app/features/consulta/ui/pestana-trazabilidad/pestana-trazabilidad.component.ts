import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ETIQUETA_DESTINO } from '@models/lote.model';
import {
  EstadoEtapa,
  EtapaTrazada,
  LineaTrazabilidad,
  TrazabilidadIngreso,
} from '@models/trazabilidad.model';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { TarjetaEtapaComponent } from '@shared/components/tarjeta-etapa/tarjeta-etapa.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { presentarEstadoLote } from '@shared/utils/presentacion-lote';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';

interface LineaVista {
  nombre: string;
  rutaPorDefinir: boolean;
  etapas: EtapaTrazada[];
}

/**
 * Trazabilidad del ingreso (HU-M06-03, HU-M07-01 CA10 y CA11), como en la maqueta: la tarjeta
 * del lote con su estado, «x de y etapas», el proceso completo y, si se cerró, su destino y la
 * fecha; debajo, el recorrido en tarjetas por etapa: el secado (común o propio) y cada línea
 * —el lote o sus partes— con las etapas de su ruta, hechas o pendientes, con fecha y
 * responsable. Sin lote, el mensaje que manda el servidor («espera en cancha»). Con la ruta por
 * decidir no se muestra proporción (CA07). Presentacional.
 */
@Component({
  selector: 'app-pestana-trazabilidad',
  standalone: true,
  imports: [
    MatIconModule,
    RouterLink,
    EstadoVacioComponent,
    FechaLimaPipe,
    InsigniaEstadoComponent,
    TarjetaEtapaComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (trazabilidad().lote; as lote) {
      <div class="pestana">
        <section class="tarjeta resumen" aria-label="Lote del ingreso">
          <div class="resumen__cabecera">
            <mat-icon class="resumen__icono" aria-hidden="true">account_tree</mat-icon>
            <div class="resumen__lote" data-prueba="lote">
              <h2 class="resumen__nombre">
                <a [routerLink]="['/lotes', lote.id]">{{ lote.nombre }}</a>
              </h2>
              <span class="resumen__codigo monoespaciado">{{ lote.codigo }}</span>
            </div>
            <app-insignia-estado [texto]="estadoLote().texto" [tono]="estadoLote().tono" />
          </div>

          @if (trazabilidad().anulado) {
            <p class="banda banda--aviso" data-prueba="anulado">
              <mat-icon aria-hidden="true">cancel</mat-icon>
              <span>Ingreso anulado: ya no suma en el lote. Su recorrido queda como referencia.</span>
            </p>
          }

          <div class="resumen__datos">
            <div class="dato" data-prueba="avance">
              <span class="dato__etiqueta">Avance</span>
              <span class="dato__valor">
                @if (trazabilidad().etapas_totales !== null) {
                  <span data-prueba="proporcion">
                    {{ trazabilidad().etapas_recorridas }} de {{ trazabilidad().etapas_totales }} etapas
                  </span>
                } @else {
                  <span data-prueba="ruta-por-decidir">
                    Ruta por decidir · {{ escribirEtapasRecorridas(trazabilidad().etapas_recorridas) }}
                  </span>
                }
                @if (trazabilidad().proceso_completo) {
                  <app-insignia-estado texto="Proceso completo" tono="exito" />
                }
              </span>
            </div>
            @if (lote.estado === 'CERRADO') {
              <div class="dato">
                <span class="dato__etiqueta">Destino</span>
                <span class="dato__valor" data-prueba="destino">{{ destino() }}</span>
              </div>
              <div class="dato">
                <span class="dato__etiqueta">Cierre</span>
                <span class="dato__valor monoespaciado" data-prueba="cierre">{{
                  lote.fecha_cierre | fechaLima
                }}</span>
              </div>
            }
          </div>
        </section>

        <div class="flujo">
          @if (secadoEnLinea(); as secado) {
            <section aria-label="Etapa común">
              <div class="flujo__titulo">
                <h3>Etapa común</h3>
                <span class="flujo__nota">Todo el lote se seca junto</span>
              </div>
              <app-tarjeta-etapa
                [nombre]="secado.nombre"
                [estado]="estadoDe(secado)"
                [fecha]="secado.fecha_hora"
                [usuario]="secado.usuario"
              />
            </section>
          } @else {
            @if (trazabilidad().secado; as secado) {
              <section data-prueba="secado" aria-label="Secado">
                <div class="flujo__titulo">
                  <h3>{{ secado.propio ? 'Secado propio' : 'Etapa común' }}</h3>
                  <span class="flujo__nota">
                    {{ secado.propio ? 'Llegó después del secado del lote' : 'Todo el lote se seca junto' }}
                  </span>
                </div>
                <app-tarjeta-etapa
                  [nombre]="secado.propio ? 'Secado propio' : 'Secado'"
                  [estado]="secado.completado ? 'hecha' : 'pendiente'"
                  [fecha]="secado.fecha_hora"
                  [usuario]="secado.usuario"
                />
              </section>
            }
          }

          @if (lineas().length > 0) {
            <div class="flujo__division">
              @if (lineas().length > 1) {
                <app-insignia-estado
                  [texto]="'Dividido en ' + lineas().length + ' partes'"
                  tono="informativo"
                  icono="call_split"
                />
              } @else {
                <span class="flujo__nota">Después del secado</span>
              }
            </div>
            <div
              class="lineas"
              [class.lineas--dos]="lineas().length === 2"
              [class.lineas--varias]="lineas().length > 2"
            >
              @for (linea of lineas(); track $index) {
                <section class="linea" data-prueba="linea" [attr.aria-label]="linea.nombre">
                  <h3 class="linea__nombre" data-prueba="linea-nombre">{{ linea.nombre }}</h3>
                  @if (linea.rutaPorDefinir) {
                    <p class="por-definir">Ruta por definir: se decide al terminar el secado.</p>
                  } @else {
                    <div class="etapas" [attr.data-cantidad]="linea.etapas.length">
                      @for (etapa of linea.etapas; track etapa.codigo) {
                        <app-tarjeta-etapa
                          [nombre]="etapa.nombre"
                          [estado]="estadoDe(etapa)"
                          [icono]="etapa.codigo === 'ENSACADO' ? 'inventory_2' : 'schedule'"
                          [fecha]="etapa.fecha_hora"
                          [usuario]="etapa.usuario"
                        />
                      }
                    </div>
                  }
                </section>
              }
            </div>
          }
        </div>
      </div>
    } @else {
      <section class="tarjeta">
        <app-estado-vacio icono="account_tree" [mensaje]="trazabilidad().mensaje ?? sinLote" />
      </section>
    }
  `,
  styles: `
    .pestana,
    .flujo {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .resumen {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 20px;
    }
    .resumen__cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .resumen__icono {
      width: 26px;
      height: 26px;
      font-size: 26px;
      color: var(--purple-b);
    }
    .resumen__lote {
      flex: 1;
      min-width: 200px;
    }
    .resumen__nombre {
      margin: 0;
      font: 600 19px/1.25 var(--font-d);
    }
    .resumen__nombre a {
      text-decoration: none;
    }
    .resumen__codigo {
      font-size: 13px;
      color: var(--label-2);
    }
    .resumen__datos {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .dato__valor {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
    }
    .banda {
      margin: 0;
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
    .lineas {
      display: grid;
      gap: 14px;
    }
    .lineas--dos {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .lineas--varias {
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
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
    .linea__nombre {
      margin: 0;
      font: 600 16px var(--font-d);
    }
    .por-definir {
      margin: 0;
      font-size: 13px;
      color: var(--label-2);
    }
    .etapas {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .etapas[data-cantidad='1'] {
      grid-template-columns: minmax(0, 1fr);
    }
    .etapas[data-cantidad='2'] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .lineas--dos .etapas,
    .lineas--varias .etapas {
      grid-template-columns: minmax(0, 1fr);
    }
    @media (max-width: 1180px) {
      .lineas--dos {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 760px) {
      .resumen__datos,
      .etapas,
      .etapas[data-cantidad] {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class PestanaTrazabilidadComponent {
  readonly trazabilidad = input.required<TrazabilidadIngreso>();

  protected readonly sinLote = 'El ingreso aún no tiene lote';

  protected readonly estadoLote = computed(() =>
    presentarEstadoLote(this.trazabilidad().lote?.estado ?? 'ABIERTO'),
  );

  protected readonly destino = computed(() => {
    const destino = this.trazabilidad().lote?.destino;
    return destino ? ETIQUETA_DESTINO[destino] : '—';
  });

  /** Sin partes, el servidor pone el secado entre las etapas de la línea: va como etapa común. */
  protected readonly secadoEnLinea = computed(
    () =>
      this.trazabilidad()
        .lineas.flatMap((l) => l.etapas)
        .find((e) => e.codigo === 'SECADO') ?? null,
  );

  protected readonly lineas = computed<LineaVista[]>(() =>
    this.trazabilidad().lineas.map((linea: LineaTrazabilidad) => {
      const etapas = linea.etapas.filter((e) => e.codigo !== 'SECADO');
      return { nombre: linea.nombre, rutaPorDefinir: linea.ruta === null && etapas.length === 0, etapas };
    }),
  );

  protected estadoDe(etapa: EtapaTrazada): EstadoEtapa {
    return etapa.completada ? 'hecha' : 'pendiente';
  }

  /** 1 → '1 etapa recorrida'; 3 → '3 etapas recorridas'. */
  protected escribirEtapasRecorridas(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'etapa recorrida', 'etapas recorridas');
  }
}
