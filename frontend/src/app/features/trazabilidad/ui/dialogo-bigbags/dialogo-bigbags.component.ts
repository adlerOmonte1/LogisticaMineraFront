import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { CuerpoBigbags, ParteLote, RespuestaBigbags } from '@models/lote.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { DatosDialogoEnvio, DialogoEnvioBase } from '@shared/dialogos/dialogo-envio.base';
import { normalizarDecimal } from '@shared/formularios/validadores';
import { CalculoBigbagsComponent, crearGrupoBigbags } from '../calculo-bigbags/calculo-bigbags.component';

export interface DatosDialogoBigbags extends DatosDialogoEnvio<CuerpoBigbags, RespuestaBigbags> {
  partes: readonly ParteLote[];
  /** La parte desde cuya tarjeta se abrió; sin ella, se elige (lote dividido). */
  parte?: number | null;
  nombreCarga?: string;
  toneladas?: string | null;
  ensacadoPrevio?: number;
}

/**
 * Asociar bigbags al ensacado (HU-M06-02 CA11 a CA13), como en la maqueta: la carga, la
 * cantidad y la cuenta del peso aproximado por bigbag, que calcula el servidor repartiendo lo
 * pendiente de ensacar; con «Recalcular» el usuario indica el peso (el servidor lo exige con su
 * mensaje, CA12). Todo peso de bigbag es estimación.
 */
@Component({
  selector: 'app-dialogo-bigbags',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    AvisoErrorComponent,
    CalculoBigbagsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ titulo }}</h2>
    @if (datosDelDialogo.nombreCarga) {
      <p class="contexto">{{ datosDelDialogo.nombreCarga }}. Bigbags llenados en el ensacado.</p>
    }
    <form [formGroup]="bigbags" (ngSubmit)="enviar()" novalidate>
      <mat-dialog-content>
        <app-aviso-error [error]="envio.error()" />
        @if (eligeParte) {
          <mat-form-field class="campo">
            <mat-label>Parte</mat-label>
            <mat-select [formControl]="parte" data-prueba="parte">
              @for (opcion of datosDelDialogo.partes; track opcion.id) {
                <mat-option [value]="opcion.id">{{ opcion.nombre }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
        <app-calculo-bigbags
          [grupo]="bigbags"
          [toneladas]="datosDelDialogo.toneladas ?? null"
          [previo]="datosDelDialogo.ensacadoPrevio ?? 0"
        />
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
          Asociar bigbags
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .campo {
      width: 100%;
    }
    .contexto {
      margin: -8px 24px 12px;
      font-size: 13.5px;
      color: var(--label-2);
    }
  `,
})
export class DialogoBigbagsComponent extends DialogoEnvioBase<
  CuerpoBigbags,
  RespuestaBigbags,
  DatosDialogoBigbags
> {
  /** Se pregunta la parte solo si el lote está dividido y no se abrió desde una de ellas. */
  protected readonly eligeParte =
    this.datosDelDialogo.partes.length > 0 && (this.datosDelDialogo.parte ?? null) === null;
  protected readonly parte = new FormControl<number | null>(this.datosDelDialogo.parte ?? null);
  protected readonly bigbags = crearGrupoBigbags();

  protected enviar(): void {
    const { cantidad, peso, recalcular } = this.bigbags.getRawValue();
    const numero = Number.parseInt(cantidad.trim(), 10);
    this.guardar({
      parte: this.parte.value,
      cantidad: Number.isNaN(numero) ? null : numero,
      recalcular,
      peso_aproximado_tn: recalcular && peso.trim() ? normalizarDecimal(peso.trim()) : null,
    });
  }
}
