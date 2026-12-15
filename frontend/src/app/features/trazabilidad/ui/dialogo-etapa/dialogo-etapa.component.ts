import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { RELOJ } from '@core/sesion/reloj';
import {
  CodigoEtapa,
  CodigoRuta,
  CuerpoBigbags,
  EtapaCatalogo,
  FraccionParte,
  ParteLote,
  PasoRecorrido,
  RespuestaLote,
  RutaCatalogo,
  SiguientePaso,
} from '@models/lote.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { DatosDialogoEnvio, DialogoEnvioBase } from '@shared/dialogos/dialogo-envio.base';
import { normalizarDecimal } from '@shared/formularios/validadores';
import { aIsoLima, obtenerFechaYHoraDeAhoraEnLima } from '@shared/utils/fecha-hora';
import { sumarFracciones, textoSuma } from '@shared/utils/fraccion';
import { escribirFechaEnLima, escribirToneladas } from '@shared/utils/formatos';
import { describirEtapas } from '../../domain/flujo-lote';
import { CalculoBigbagsComponent, crearGrupoBigbags } from '../calculo-bigbags/calculo-bigbags.component';

/** Lo que el usuario llenó para registrar un paso; la página lo convierte en la llamada. */
export interface ValorEtapa {
  ruta: CodigoRuta | null;
  /** ISO con el desfase de Lima, o `null` para que el servidor use «ahora». */
  fecha_hora: string | null;
  horas_molienda: string | null;
  observacion: string;
  bigbags: CuerpoBigbags | null;
  /** Reparto del secado propio de un tardío entre las partes (HU-M06-04 CA09). */
  fracciones: FraccionParte[];
}

export interface DatosDialogoEtapa extends DatosDialogoEnvio<ValorEtapa, RespuestaLote> {
  siguiente: SiguientePaso;
  nombreEtapa: string;
  rutas: readonly RutaCatalogo[];
  partes: readonly ParteLote[];
  etapas?: readonly EtapaCatalogo[];
  /** Toneladas de la carga, para decirlas y estimar los bigbags. */
  toneladas?: string | null;
  /** La etapa registrada antes en esa carga, solo para informarla. */
  anterior?: PasoRecorrido | null;
  /** Lo ya ensacado (≈) de esa carga. */
  ensacadoPrevio?: number;
}

interface OpcionRuta {
  codigo: CodigoRuta;
  primera: string;
  descripcion: string;
  empiezaConMolienda: boolean;
}

/**
 * Registrar el paso que ofrece el servidor, como «Registrar paso» de la maqueta. Arriba, la
 * carga con sus toneladas y la etapa anterior. Solo pregunta lo que esa etapa necesita: qué
 * sigue después del secado, en tarjetas por ruta (HU-M06-02 CA02); las horas en la molienda
 * (CA10); los bigbags en el ensacado, con la cuenta del peso a la vista (CA11) y el reparto
 * entre partes en el secado de un tardío (CA14). La fecha viene en «ahora»: registrar suele ser
 * dos toques (RNF-M06-06). Fechas futuras o anteriores a la etapa previa las rechaza el
 * servidor con su mensaje (CA06 a CA08).
 */
@Component({
  selector: 'app-dialogo-etapa',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    AvisoErrorComponent,
    CalculoBigbagsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ titulo }}</h2>
    <p class="contexto" data-prueba="carga">{{ contexto }}</p>
    <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
      <mat-dialog-content>
        <app-aviso-error [error]="envio.error()" />

        @if (eligeRuta) {
          <fieldset class="rutas" data-prueba="ruta">
            <legend class="etiqueta">¿Qué etapa sigue después del secado? *</legend>
            @for (opcion of opciones; track opcion.codigo) {
              <label class="opcion" [class.opcion--elegida]="rutaElegida() === opcion.codigo">
                <input
                  type="radio"
                  formControlName="ruta"
                  [value]="opcion.codigo"
                  [attr.data-prueba]="'ruta-' + opcion.codigo"
                />
                <span>
                  <strong class="opcion__titulo">{{ opcion.primera }}</strong>
                  <span class="opcion__detalle">Ruta: {{ opcion.descripcion }}</span>
                </span>
              </label>
            }
          </fieldset>
        }

        <mat-form-field class="campo">
          <mat-label>Fecha y hora en que terminó</mat-label>
          <input matInput type="datetime-local" formControlName="fecha_hora" data-prueba="fecha-hora" />
        </mat-form-field>

        @if (esMolienda()) {
          <mat-form-field class="campo">
            <mat-label>Horas de molienda (opcional)</mat-label>
            <input
              matInput
              formControlName="horas_molienda"
              inputmode="decimal"
              autocomplete="off"
              placeholder="Ej. 4"
              data-prueba="horas"
            />
            <span matTextSuffix>h</span>
            <mat-hint
              >Tiempo de uso del molino. Con él se calcula cuántas toneladas por hora se molieron.</mat-hint
            >
          </mat-form-field>
        }

        @if (esEnsacado) {
          <app-calculo-bigbags
            [grupo]="formulario.controls.bigbags"
            [toneladas]="datosDelDialogo.toneladas ?? null"
            [previo]="datosDelDialogo.ensacadoPrevio ?? 0"
            [opcional]="true"
          />
        }

        @if (repartir) {
          <fieldset class="reparto">
            <legend class="etiqueta">Reparto entre las partes</legend>
            @for (parte of datosDelDialogo.partes; track parte.id; let i = $index) {
              <mat-form-field class="campo">
                <mat-label>{{ parte.nombre }}</mat-label>
                <input
                  matInput
                  [formControl]="fracciones.controls[i]"
                  autocomplete="off"
                  data-prueba="reparto"
                />
              </mat-form-field>
            }
            <p class="suma" [class.suma--aviso]="!suma().completa" role="status" data-prueba="suma">
              Suma: <strong>{{ textoSuma(suma().suma) }}</strong> de 1
              @if (suma().completa) {
                <mat-icon class="suma__ok" aria-label="Correcto">check</mat-icon>
              }
            </p>
          </fieldset>
        }

        <mat-form-field class="campo">
          <mat-label>Observación</mat-label>
          <textarea
            matInput
            rows="2"
            formControlName="observacion"
            placeholder="Opcional. Ej. cancha 2, secado al sol"
            data-prueba="observacion"
          ></textarea>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-stroked-button type="button" (click)="cerrar()">Cancelar</button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          class="confirmar"
          [disabled]="envio.enviando()"
          data-prueba="enviar"
        >
          Registrar paso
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
    .etiqueta {
      margin-bottom: 8px;
      padding: 0;
      font-size: 13px;
      font-weight: 600;
      color: var(--label-2);
    }
    .rutas,
    .reparto {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0 0 16px;
      padding: 0;
      border: 0;
    }
    .opcion {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--stroke);
      border-radius: 4px;
      background: var(--surface);
      cursor: pointer;
    }
    .opcion input {
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: var(--gold-h);
    }
    .opcion--elegida {
      border-color: var(--gold-h);
      background: var(--accent-tint);
    }
    .opcion__titulo {
      display: block;
      font-size: 14px;
    }
    .opcion__detalle {
      font-size: 12px;
      color: var(--label-2);
    }
    .suma {
      display: flex;
      align-items: center;
      gap: 4px;
      margin: 0;
    }
    .suma--aviso {
      color: var(--orange);
    }
    .suma__ok {
      color: var(--green);
    }
    .confirmar {
      min-height: var(--altura-toque);
    }
  `,
})
export class DialogoEtapaComponent extends DialogoEnvioBase<ValorEtapa, RespuestaLote, DatosDialogoEtapa> {
  protected readonly textoSuma = textoSuma;

  protected readonly eligeRuta = this.datosDelDialogo.siguiente.elegir_ruta;
  protected readonly esEnsacado = this.datosDelDialogo.siguiente.etapa === 'ENSACADO';
  /** El secado de un tardío se reparte entre las partes cuando el lote ya está dividido. */
  protected readonly repartir =
    this.datosDelDialogo.siguiente.ingreso !== null &&
    this.datosDelDialogo.siguiente.etapa === 'SECADO' &&
    this.datosDelDialogo.partes.length > 0;

  protected readonly opciones: readonly OpcionRuta[] = this.datosDelDialogo.rutas.map((ruta) => {
    const etapas = ruta.etapas.filter((e) => e !== 'SECADO');
    const nombres = etapas.map((e) => this.nombreEtapa(e));
    return {
      codigo: ruta.codigo,
      primera: nombres[0] ?? ruta.nombre,
      descripcion: describirEtapas(nombres).toLowerCase(),
      empiezaConMolienda: etapas[0] === 'MOLIENDA',
    };
  });

  /** «Lote A, 13,20 t. Etapa anterior: Secado, 03/11/2026 09:00.» */
  protected readonly contexto = this.armarContexto();

  protected readonly fracciones = new FormArray(
    this.datosDelDialogo.partes.map((p) => new FormControl(p.fraccion, { nonNullable: true })),
  );

  protected readonly formulario = new FormGroup({
    ruta: new FormControl<CodigoRuta | null>(null),
    fecha_hora: new FormControl(escribirAhoraParaElCampo(inject(RELOJ)()), { nonNullable: true }),
    horas_molienda: new FormControl('', { nonNullable: true }),
    observacion: new FormControl('', { nonNullable: true }),
    bigbags: crearGrupoBigbags(),
  });

  protected readonly rutaElegida = toSignal(this.formulario.controls.ruta.valueChanges, {
    initialValue: null,
  });

  /** La molienda, o la ruta elegida tras el secado si empieza moliendo (se registra con ella). */
  protected readonly esMolienda = computed(
    () =>
      this.datosDelDialogo.siguiente.etapa === 'MOLIENDA' ||
      (this.eligeRuta && this.opciones.some((o) => o.codigo === this.rutaElegida() && o.empiezaConMolienda)),
  );

  private readonly valoresReparto = toSignal(this.fracciones.valueChanges, {
    initialValue: this.fracciones.getRawValue(),
  });
  protected readonly suma = computed(() => sumarFracciones(this.valoresReparto().map((f) => f ?? '')));

  protected enviar(): void {
    const valor = this.formulario.getRawValue();
    const cantidad = Number.parseInt(valor.bigbags.cantidad.trim(), 10);
    this.guardar({
      ruta: this.eligeRuta ? valor.ruta : null,
      // «Ahora» se propone redondeado al minuto: enviarlo tal cual puede quedar antes del paso
      // anterior del mismo minuto. Si el usuario no la tocó, la pone el servidor.
      fecha_hora: this.formulario.controls.fecha_hora.dirty ? aIsoLima(valor.fecha_hora) : null,
      horas_molienda:
        this.esMolienda() && valor.horas_molienda.trim()
          ? normalizarDecimal(valor.horas_molienda.trim())
          : null,
      observacion: valor.observacion.trim(),
      bigbags:
        this.esEnsacado && !Number.isNaN(cantidad)
          ? {
              cantidad,
              recalcular: valor.bigbags.recalcular,
              peso_aproximado_tn:
                valor.bigbags.recalcular && valor.bigbags.peso.trim()
                  ? normalizarDecimal(valor.bigbags.peso.trim())
                  : null,
            }
          : null,
      fracciones: this.repartir
        ? this.datosDelDialogo.partes.map((p, i) => ({
            parte: p.id,
            fraccion: (this.fracciones.at(i).value ?? '').trim(),
          }))
        : [],
    });
  }

  private nombreEtapa(codigo: CodigoEtapa): string {
    const nombre = this.datosDelDialogo.etapas?.find((e) => e.codigo === codigo)?.nombre;
    return nombre ?? codigo.charAt(0) + codigo.slice(1).toLowerCase();
  }

  private armarContexto(): string {
    const { siguiente, toneladas, anterior } = this.datosDelDialogo;
    const carga = toneladas ? `${siguiente.carga}, ${escribirToneladas(toneladas)}.` : `${siguiente.carga}.`;
    const previa = anterior
      ? `Etapa anterior: ${anterior.etapa_texto}, ${escribirFechaEnLima(anterior.fecha_hora)}.`
      : siguiente.etapa === 'SECADO'
        ? 'Primera etapa del proceso.'
        : '';
    return [carga, previa].filter(Boolean).join(' ');
  }
}

/**
 * «Ahora» en la zona de la planta, con el formato de un `datetime-local`; solo se muestra.
 * Ejemplo: → '2026-12-12T10:30'.
 */
function escribirAhoraParaElCampo(ahoraEnMilisegundos: number): string {
  const ahora = obtenerFechaYHoraDeAhoraEnLima(ahoraEnMilisegundos); // { fecha: '2026-12-12', hora: '10:30' }
  return `${ahora.fecha}T${ahora.hora}`;
}
