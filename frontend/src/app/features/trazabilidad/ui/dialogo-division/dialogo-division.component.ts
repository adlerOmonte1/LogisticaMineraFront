import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { CodigoRuta, ParteNueva, RespuestaLote, RutaCatalogo } from '@models/lote.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { DatosDialogoEnvio, DialogoEnvioBase } from '@shared/dialogos/dialogo-envio.base';
import { parsearFraccion, sumarFracciones, textoSuma } from '@shared/utils/fraccion';
import { escribirToneladas } from '@shared/utils/formatos';

export interface DatosDialogoDivision extends DatosDialogoEnvio<ParteNueva[], RespuestaLote> {
  rutas: readonly RutaCatalogo[];
  /** Con el nombre, se proponen dos mitades como en la maqueta: molido y zaranda. */
  nombreLote?: string;
  /** Total del lote, para estimar las toneladas de cada parte (fracción × total). */
  toneladas?: string;
}

/** De 2 a 6 partes (HU-M06-04 CA05): el formulario no deja agregar la séptima. */
export const MIN_PARTES = 2;
export const MAX_PARTES = 6;

function nuevaParte(
  nombre = '',
  fraccion = '',
  ruta: CodigoRuta | '' = '',
): FormGroup<{
  nombre: FormControl<string>;
  fraccion: FormControl<string>;
  ruta: FormControl<CodigoRuta | ''>;
}> {
  return new FormGroup({
    nombre: new FormControl(nombre, { nonNullable: true }),
    fraccion: new FormControl(fraccion, { nonNullable: true }),
    ruta: new FormControl<CodigoRuta | ''>(ruta, { nonNullable: true }),
  });
}

/**
 * Dividir el lote en partes, cada una con su nombre, su fracción (`1/3`, `0.5`) y su ruta.
 * Mientras se escribe se muestra la suma y cuánto falta para la unidad (RNF-M06-10, HU-M06-04
 * CA04); el aviso no bloquea el envío: quien lo rechaza, con su mensaje literal, es el servidor
 * (partes incompletas, nombres repetidos, fracciones que no suman).
 */
@Component({
  selector: 'app-dialogo-division',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    AvisoErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ titulo }}</h2>
    <p class="contexto">
      Indique la fracción de cada parte y su ruta; las fracciones deben sumar la unidad.
      @if (datosDelDialogo.toneladas) {
        Total del lote: {{ total }}.
      }
    </p>
    <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
      <mat-dialog-content>
        <app-aviso-error [error]="envio.error()" />
        <div class="partes">
          @for (parte of partes.controls; track parte; let i = $index) {
            <fieldset class="parte" [formGroup]="parte" data-prueba="parte">
              <legend class="parte__titulo">
                Parte {{ i + 1 }}
                @if (estimadas()[i]; as estimada) {
                  <span class="parte__toneladas" data-prueba="estimada">≈ {{ estimada }}</span>
                }
              </legend>
              @if (partes.length > minimo) {
                <button
                  mat-icon-button
                  type="button"
                  class="parte__quitar"
                  data-prueba="quitar-parte"
                  [attr.aria-label]="'Quitar la parte ' + (i + 1)"
                  (click)="quitar(i)"
                >
                  <mat-icon>close</mat-icon>
                </button>
              }
              <div class="parte__campos">
                <mat-form-field class="parte__nombre">
                  <mat-label>Nombre</mat-label>
                  <input matInput formControlName="nombre" autocomplete="off" data-prueba="nombre" />
                </mat-form-field>
                <mat-form-field>
                  <mat-label>Fracción</mat-label>
                  <input
                    matInput
                    formControlName="fraccion"
                    inputmode="text"
                    autocomplete="off"
                    placeholder="1/2, 0,5"
                    data-prueba="fraccion"
                  />
                </mat-form-field>
                <mat-form-field>
                  <mat-label>Ruta</mat-label>
                  <mat-select formControlName="ruta" data-prueba="ruta">
                    @for (ruta of datosDelDialogo.rutas; track ruta.codigo) {
                      <mat-option [value]="ruta.codigo">{{ ruta.nombre }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
            </fieldset>
          }
        </div>
        <button
          mat-stroked-button
          type="button"
          class="agregar"
          data-prueba="agregar-parte"
          [disabled]="partes.length >= maximo"
          (click)="agregar()"
        >
          <mat-icon>add</mat-icon>
          Agregar parte
        </button>

        <p class="suma" [class.suma--aviso]="!suma().completa" role="status" data-prueba="suma">
          Suma de las fracciones: <strong>{{ textoSuma(suma().suma) }}</strong> de 1
          @if (suma().hayIlegibles) {
            · hay una fracción que no se entiende
          } @else if (!suma().completa) {
            ·
            {{
              suma().falta > 0
                ? 'faltan ' + textoSuma(suma().falta)
                : 'se pasa por ' + textoSuma(-suma().falta)
            }}
          } @else {
            <mat-icon class="suma__ok" aria-label="Correcto">check</mat-icon>
          }
        </p>
        <p class="nota">
          El secado se registra para todo el lote. Después, cada parte sigue su ruta y se ensaca por separado.
          Las toneladas de cada parte son una estimación: fracción × total.
        </p>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-stroked-button type="button" (click)="cerrar()">Cancelar</button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="envio.enviando()"
          data-prueba="enviar"
        >
          Dividir lote
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .contexto {
      margin: -8px 24px 12px;
      font-size: 13.5px;
      color: var(--label-2);
    }
    .partes {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .parte {
      position: relative;
      margin: 0;
      padding: 12px 16px 0;
      border: 1px solid var(--border);
      border-top: 3px solid var(--purple-b);
      border-radius: 6px;
      background: var(--surface-2);
    }
    .parte__titulo {
      float: left;
      width: 100%;
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 8px;
      padding: 0;
      font: 600 15px var(--font-d);
    }
    .parte__toneladas {
      font: 500 13px var(--font);
      color: var(--label-2);
    }
    .parte__quitar {
      position: absolute;
      top: 2px;
      right: 2px;
    }
    .parte__campos {
      clear: both;
      display: grid;
      grid-template-columns: 1fr;
      gap: 0 12px;
    }
    @media (min-width: 600px) {
      .parte__campos {
        grid-template-columns: 1fr 1fr;
      }
      .parte__nombre {
        grid-column: 1 / -1;
      }
    }
    .agregar {
      margin-top: 12px;
    }
    .suma {
      display: flex;
      align-items: center;
      gap: 4px;
      margin: 12px 0 0;
    }
    .suma--aviso {
      color: var(--orange);
    }
    .suma__ok {
      color: var(--green);
    }
    .nota {
      margin: 8px 0 0;
      font-size: 13px;
      color: var(--label-2);
    }
  `,
})
export class DialogoDivisionComponent extends DialogoEnvioBase<
  ParteNueva[],
  RespuestaLote,
  DatosDialogoDivision
> {
  protected readonly minimo = MIN_PARTES;
  protected readonly maximo = MAX_PARTES;
  protected readonly textoSuma = textoSuma;

  protected readonly partes = new FormArray(
    this.datosDelDialogo.nombreLote
      ? [
          nuevaParte(
            `${this.datosDelDialogo.nombreLote} Molido`,
            '1/2',
            this.rutaSiExiste('MOLIENDA_ENSACADO'),
          ),
          nuevaParte(
            `${this.datosDelDialogo.nombreLote} Zaranda`,
            '1/2',
            this.rutaSiExiste('ZARANDEO_ENSACADO'),
          ),
        ]
      : [nuevaParte(), nuevaParte()],
  );
  protected readonly total = escribirToneladas(this.datosDelDialogo.toneladas);
  protected readonly formulario = new FormGroup({ partes: this.partes });

  private readonly valores = toSignal(this.partes.valueChanges, { initialValue: this.partes.getRawValue() });
  protected readonly suma = computed(() => sumarFracciones(this.valores().map((p) => p.fraccion ?? '')));

  /** ≈ toneladas de cada parte mientras se escribe: estimación, como la hará el servidor. */
  protected readonly estimadas = computed(() => {
    const total = Number(this.datosDelDialogo.toneladas);
    return this.valores().map((p) => {
      const fraccion = parsearFraccion(p.fraccion ?? '');
      return this.datosDelDialogo.toneladas && fraccion !== null && fraccion > 0
        ? escribirToneladas(total * fraccion)
        : null;
    });
  });

  private rutaSiExiste(codigo: CodigoRuta): CodigoRuta | '' {
    return this.datosDelDialogo.rutas.some((r) => r.codigo === codigo) ? codigo : '';
  }

  protected agregar(): void {
    if (this.partes.length < MAX_PARTES) {
      this.partes.push(nuevaParte());
    }
  }

  protected quitar(indice: number): void {
    if (this.partes.length > MIN_PARTES) {
      this.partes.removeAt(indice);
    }
  }

  protected enviar(): void {
    this.guardar(
      this.partes
        .getRawValue()
        .map((p) => ({ nombre: p.nombre.trim(), fraccion: p.fraccion.trim(), ruta: p.ruta })),
    );
  }
}
