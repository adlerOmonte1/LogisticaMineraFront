import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { CuerpoAsignar, DisponiblesLote, IngresoDisponible, RespuestaLote } from '@models/lote.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { DatosDialogoEnvio, DialogoEnvioBase } from '@shared/dialogos/dialogo-envio.base';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { elegirPalabraSegunCantidad, escribirCantidadEnSingularOPlural } from '@shared/utils/textos';

export interface DatosDialogoAsignar extends DatosDialogoEnvio<CuerpoAsignar, RespuestaLote> {
  disponibles: DisponiblesLote;
  /** Nombre del tipo (o tipos) de mineral del lote, para titular la lista. */
  minerales?: string;
  /** Aviso del momento del lote: si ya inició el recorrido o ya se secó (ingresos tardíos). */
  aviso?: string | null;
}

/**
 * Agregar ingresos al lote en un panel lateral, como en la maqueta (HU-M06-01 CA04 a CA09, CA14,
 * CA20). Cada ingreso se reconoce por lo que se ve en planta: la **placa** destacada, la fecha y
 * la hora del pesaje y el peso neto; el código queda como dato de apoyo. Los del mineral del lote
 * van primero; los de otro tipo se muestran al pulsar «Agregar de otro tipo de mineral». Si se
 * elige alguno de otro mineral, el campo de autorización aparece **antes** de enviar (CA20); que
 * falte, que el ingreso esté anulado o En proceso, o que no haya selección, lo dice el servidor
 * con su mensaje.
 */
@Component({
  selector: 'app-dialogo-asignar',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    AvisoErrorComponent,
    EstadoVacioComponent,
    FechaLimaPipe,
    ToneladasPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="panel" (submit)="$event.preventDefault(); enviar()" novalidate>
      <header class="panel__cabecera">
        <div>
          <h2 class="panel__titulo">{{ titulo }}</h2>
          <p class="panel__subtitulo">Los anulados y los En proceso no se agregan.</p>
        </div>
        <button mat-icon-button type="button" class="panel__cerrar" aria-label="Cerrar" (click)="cerrar()">
          <mat-icon>close</mat-icon>
        </button>
      </header>

      <div class="panel__cuerpo">
        <app-aviso-error [error]="envio.error()" />

        @if (!hayDisponibles) {
          <app-estado-vacio
            icono="move_to_inbox"
            mensaje="No hay ingresos disponibles"
            data-prueba="sin-disponibles"
          >
            <p class="nota">Todos los ingresos registrados ya están en un lote en recorrido o cerrado.</p>
          </app-estado-vacio>
        } @else {
          @if (datosDelDialogo.aviso) {
            <p class="banda banda--aviso">
              <mat-icon aria-hidden="true">info</mat-icon>
              <span>{{ datosDelDialogo.aviso }}</span>
            </p>
          }

          <section class="grupo" aria-labelledby="titulo-propios">
            <div class="grupo__cabecera">
              <h3 id="titulo-propios" class="grupo__titulo">
                {{ datosDelDialogo.minerales || 'Mineral del lote' }}
              </h3>
              <span class="grupo__cuenta">{{
                escribirCantidadDeIngresos(datosDelDialogo.disponibles.ingresos.length)
              }}</span>
            </div>
            @for (ingreso of datosDelDialogo.disponibles.ingresos; track ingreso.id) {
              <ng-container *ngTemplateOutlet="fila; context: { $implicit: ingreso }" />
            } @empty {
              <p class="nota">No hay ingresos registrados de este mineral disponibles.</p>
            }
          </section>

          @if (datosDelDialogo.disponibles.otros_minerales.length > 0) {
            @if (!verOtros()) {
              <button
                mat-stroked-button
                type="button"
                class="ver-otros"
                data-prueba="ver-otros"
                (click)="verOtros.set(true)"
              >
                <mat-icon>add</mat-icon>
                Agregar de otro tipo de mineral ({{ cantidadOtros }})
              </button>
            } @else {
              <section class="otros" aria-labelledby="titulo-otros">
                <h3 id="titulo-otros" class="grupo__titulo" data-prueba="otros-minerales">
                  Agregar de otro tipo de mineral
                </h3>
                <p class="banda banda--aviso">
                  <mat-icon aria-hidden="true">warning</mat-icon>
                  <span>
                    Solo con autorización: el ingreso se unifica al lote aunque sea de otro tipo de mineral.
                    El mineral se suma a la lista del lote y el ingreso queda marcado como «Otro mineral».
                  </span>
                </p>
                @for (grupo of datosDelDialogo.disponibles.otros_minerales; track grupo.tipo_mineral.id) {
                  <div class="grupo">
                    <div class="grupo__cabecera">
                      <strong>{{ grupo.tipo_mineral.nombre }}</strong>
                      <span class="grupo__cuenta">{{
                        escribirCantidadDeIngresos(grupo.ingresos.length)
                      }}</span>
                    </div>
                    @for (ingreso of grupo.ingresos; track ingreso.id) {
                      <ng-container *ngTemplateOutlet="fila; context: { $implicit: ingreso }" />
                    }
                  </div>
                }
              </section>
            }
          }

          @if (pideAutorizacion()) {
            <mat-form-field class="campo">
              <mat-label>Autorización o motivo</mat-label>
              <textarea
                matInput
                rows="2"
                [formControl]="autorizacion"
                placeholder="Ej. autorizado por el gerente: óxido de ley similar, se procesa junto"
                data-prueba="autorizacion"
              ></textarea>
              <mat-hint>Obligatorio si elige ingresos de otro tipo de mineral.</mat-hint>
            </mat-form-field>
          }
        }
      </div>

      <footer class="panel__pie">
        @if (hayDisponibles) {
          <span class="panel__seleccion" role="status" data-prueba="seleccion">
            @if (seleccion().size > 0) {
              <strong>{{ seleccion().size }}</strong> {{ elegirPalabraElegido(seleccion().size) }} ·
              {{ toneladasElegidas() | toneladas }}
            } @else {
              Elija los ingresos
            }
          </span>
        }
        <button mat-stroked-button type="button" (click)="cerrar()">
          {{ hayDisponibles ? 'Cancelar' : 'Cerrar' }}
        </button>
        @if (hayDisponibles) {
          <button
            mat-flat-button
            color="primary"
            type="submit"
            [disabled]="envio.enviando()"
            data-prueba="enviar"
          >
            Agregar
          </button>
        }
      </footer>
    </form>

    <ng-template #fila let-ingreso>
      <label
        class="ingreso"
        [class.ingreso--elegido]="seleccion().has(ingreso.id)"
        [attr.data-prueba]="'ingreso-' + ingreso.id"
      >
        <input type="checkbox" [checked]="seleccion().has(ingreso.id)" (change)="alternar(ingreso.id)" />
        <mat-icon class="ingreso__icono" aria-hidden="true">local_shipping</mat-icon>
        <span class="ingreso__datos">
          <strong class="ingreso__placa" data-prueba="placa">{{ ingreso.placa }}</strong>
          <span class="ingreso__cuando">
            {{ ingreso.fecha_hora_pesaje | fechaLima: 'fecha' }} ·
            <strong>{{ ingreso.fecha_hora_pesaje | fechaLima: 'hora' }}</strong>
          </span>
          <span class="ingreso__codigo">{{ ingreso.codigo }}</span>
          @if (ingreso.lote_actual) {
            <span class="ingreso__traslado" data-prueba="lote-actual">
              Ahora en {{ ingreso.lote_actual }}: se trasladará
            </span>
          }
        </span>
        <span class="ingreso__peso">{{ ingreso.peso_neto_tn | toneladas }}</span>
      </label>
    </ng-template>
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    .panel {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .panel__cabecera {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 20px 16px 12px 24px;
    }
    .panel__cabecera > div {
      flex: 1;
      min-width: 0;
    }
    .panel__titulo {
      margin: 0;
      font: 700 22px/1.2 var(--font-d);
    }
    .panel__subtitulo {
      margin: 4px 0 0;
      font-size: 13.5px;
      color: var(--label-2);
    }
    .panel__cerrar {
      border: 1px solid var(--stroke);
      border-radius: 4px;
    }
    .panel__cuerpo {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 6px 24px 22px;
    }
    .panel__pie {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding: 14px 20px;
      border-top: 1px solid var(--border);
      background: var(--surface-2);
    }
    .panel__seleccion {
      flex: 1;
      font-size: 13.5px;
      color: var(--label-2);
    }
    .banda {
      margin: 0;
    }
    .grupo,
    .otros {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .grupo__cabecera {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .grupo__titulo {
      margin: 0;
      font: 600 16px var(--font-d);
    }
    .grupo__cuenta,
    .nota {
      margin: 0;
      font-size: 12.5px;
      color: var(--label-2);
    }
    .ingreso {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid var(--sep);
      border-radius: 6px;
      background: var(--surface);
      cursor: pointer;
      transition:
        background 0.12s,
        border-color 0.12s;
    }
    .ingreso:hover {
      background: var(--hover);
    }
    .ingreso--elegido,
    .ingreso--elegido:hover {
      border-color: var(--gold-h);
      background: var(--accent-tint);
    }
    .ingreso input {
      flex: none;
      width: 20px;
      height: 20px;
      margin: 0;
      accent-color: var(--gold-h);
    }
    .ingreso__icono {
      flex: none;
      color: var(--label-3);
    }
    .ingreso__datos {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .ingreso__placa {
      font: 700 18px/1.15 var(--font-d);
      letter-spacing: 0.04em;
    }
    .ingreso__cuando {
      font-size: 13.5px;
      color: var(--label-2);
      font-variant-numeric: tabular-nums;
    }
    .ingreso__cuando strong {
      color: var(--label);
    }
    .ingreso__codigo {
      font-size: 11.5px;
      color: var(--label-3);
    }
    .ingreso__traslado {
      font-size: 12px;
      font-weight: 600;
      color: var(--orange);
    }
    .ingreso__peso {
      flex: none;
      font: 700 17px var(--font-d);
      font-variant-numeric: tabular-nums;
    }
    .ver-otros {
      width: 100%;
    }
    .campo {
      width: 100%;
    }
  `,
})
export class DialogoAsignarComponent extends DialogoEnvioBase<
  CuerpoAsignar,
  RespuestaLote,
  DatosDialogoAsignar
> {
  protected readonly seleccion = signal<ReadonlySet<number>>(new Set());
  protected readonly verOtros = signal(false);
  protected readonly autorizacion = new FormControl('', { nonNullable: true });

  protected readonly hayDisponibles =
    this.datosDelDialogo.disponibles.ingresos.length > 0 ||
    this.datosDelDialogo.disponibles.otros_minerales.length > 0;

  protected readonly cantidadOtros = this.datosDelDialogo.disponibles.otros_minerales.reduce(
    (s, g) => s + g.ingresos.length,
    0,
  );

  private readonly todos: readonly IngresoDisponible[] = [
    ...this.datosDelDialogo.disponibles.ingresos,
    ...this.datosDelDialogo.disponibles.otros_minerales.flatMap((g) => g.ingresos),
  ];

  /** Ids de los ingresos de otro mineral: los que exigen autorización. */
  private readonly deOtroMineral = new Set(
    this.datosDelDialogo.disponibles.otros_minerales.flatMap((g) => g.ingresos.map((i) => i.id)),
  );

  protected readonly pideAutorizacion = computed(() =>
    [...this.seleccion()].some((id) => this.deOtroMineral.has(id)),
  );

  /** Suma de lo elegido, solo para orientar: el total del lote lo calcula el servidor. */
  protected readonly toneladasElegidas = computed(() =>
    this.todos.filter((i) => this.seleccion().has(i.id)).reduce((s, i) => s + Number(i.peso_neto_tn ?? 0), 0),
  );

  /** 1 → '1 ingreso'; 4 → '4 ingresos'. */
  protected escribirCantidadDeIngresos(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'ingreso', 'ingresos');
  }

  /** La palabra que va junto a la cifra en negrita: 1 → 'elegido'; 3 → 'elegidos'. */
  protected elegirPalabraElegido(cantidad: number): string {
    return elegirPalabraSegunCantidad(cantidad, 'elegido', 'elegidos');
  }

  protected alternar(id: number): void {
    this.seleccion.update((actual) => {
      const nueva = new Set(actual);
      if (!nueva.delete(id)) {
        nueva.add(id);
      }
      return nueva;
    });
  }

  protected enviar(): void {
    this.guardar({
      ingresos: [...this.seleccion()],
      autorizacion: this.pideAutorizacion() ? this.autorizacion.value.trim() : '',
    });
  }
}
