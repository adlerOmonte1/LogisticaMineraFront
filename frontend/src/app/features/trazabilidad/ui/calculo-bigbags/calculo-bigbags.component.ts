import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { escribirToneladas } from '@shared/utils/formatos';

export type GrupoBigbags = FormGroup<{
  cantidad: FormControl<string>;
  peso: FormControl<string>;
  recalcular: FormControl<boolean>;
}>;

export function crearGrupoBigbags(): GrupoBigbags {
  return new FormGroup({
    cantidad: new FormControl('', { nonNullable: true }),
    peso: new FormControl('', { nonNullable: true }),
    recalcular: new FormControl(false, { nonNullable: true }),
  });
}

const TOLERANCIA_TN = 0.005;

/**
 * Bigbags llenados en el ensacado, como el bloque de la maqueta: la cantidad, el peso
 * aproximado de cada uno —que lo calcula el sistema repartiendo lo pendiente de ensacar, salvo
 * que se marque «Recalcular» para indicarlo— y, mientras se escribe, la cuenta que hará el
 * servidor. Todo es estimación (RNF-M06-09); el servidor tiene la última palabra (HU-M06-02
 * CA11, CA12). Presentacional sobre el `FormGroup` que le pasan.
 */
@Component({
  selector: 'app-calculo-bigbags',
  standalone: true,
  imports: [ReactiveFormsModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, ToneladasPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="bloque" [formGroup]="grupo()">
      <legend class="bloque__titulo">
        Bigbags llenados
        @if (opcional()) {
          <span class="bloque__opcional">(opcional)</span>
        }
      </legend>
      <div class="bloque__campos">
        <mat-form-field>
          <mat-label>Cantidad</mat-label>
          <input
            matInput
            formControlName="cantidad"
            inputmode="numeric"
            autocomplete="off"
            placeholder="0"
            data-prueba="bigbags"
          />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Peso aproximado c/u</mat-label>
          <input
            matInput
            formControlName="peso"
            inputmode="decimal"
            autocomplete="off"
            [readonly]="!valores().recalcular"
            [placeholder]="valores().recalcular ? 'Ej. 1,50' : 'Lo calcula el sistema'"
            data-prueba="peso"
          />
          <span matTextSuffix>t</span>
        </mat-form-field>
      </div>
      <mat-checkbox formControlName="recalcular" data-prueba="recalcular">
        Recalcular: indicar yo el peso de cada bigbag
      </mat-checkbox>
      <p class="bloque__cuenta" role="status" data-prueba="cuenta-bigbags">
        @switch (cuenta().tipo) {
          @case ('base') {
            {{ textoBase() }}
          }
          @case ('estimado') {
            ≈ <strong>{{ cuenta().valor | toneladas }}</strong> por bigbag: {{ pendiente() | toneladas }}
            {{ previo() > 0 ? 'pendientes de ensacar' : 'registradas' }} ÷ {{ cuenta().cantidad }} bigbags.
          }
          @case ('ya-ensacado') {
            Lo registrado ya está ensacado. Marque Recalcular para indicar el peso de estos bigbags.
          }
          @case ('falta-peso') {
            Indique el peso aproximado de cada bigbag.
          }
          @case ('recalculado') {
            Total ensacado ≈ <strong>{{ cuenta().valor | toneladas }}</strong> de
            {{ toneladas() | toneladas }} registradas ·
            @if (cuenta().diferencia > TOLERANCIA) {
              <span class="bloque__aviso"
                >+{{ cuenta().diferencia | toneladas }}: supera lo registrado, revise</span
              >
            } @else if (cuenta().diferencia < -TOLERANCIA) {
              {{ cuenta().diferencia | toneladas }} (merma por secado)
            } @else {
              igual a lo registrado
            }
          }
        }
      </p>
    </fieldset>
  `,
  styles: `
    .bloque {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 0 0 16px;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface-2);
    }
    .bloque__titulo {
      float: left;
      width: 100%;
      margin-bottom: 8px;
      padding: 0;
      font: 600 16px var(--font-d);
    }
    .bloque__opcional {
      font: 400 13px var(--font);
      color: var(--label-3);
    }
    .bloque__campos {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 12px;
    }
    .bloque__cuenta {
      margin: 8px 0 0;
      font-size: 13px;
    }
    .bloque__aviso {
      color: var(--orange);
      font-weight: 600;
    }
    @media (max-width: 480px) {
      .bloque__campos {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class CalculoBigbagsComponent implements OnInit {
  readonly grupo = input.required<GrupoBigbags>();
  /** Toneladas registradas de la carga (o aproximadas, si es una parte). */
  readonly toneladas = input<string | null>(null);
  /** Lo ya ensacado (≈) de esa carga. */
  readonly previo = input(0);
  readonly opcional = input(false);

  protected readonly TOLERANCIA = TOLERANCIA_TN;
  private readonly destroyRef = inject(DestroyRef);

  protected readonly valores = signal({ cantidad: '', peso: '', recalcular: false });

  protected readonly pendiente = computed(() => Math.max(Number(this.toneladas() ?? 0) - this.previo(), 0));

  protected readonly textoBase = computed(() => {
    const previo = this.previo();
    const ensacado =
      previo > 0
        ? `, ya ensacado ≈ ${escribirToneladas(previo)}, pendiente ≈ ${escribirToneladas(this.pendiente())}`
        : '';
    return `Registrado: ${escribirToneladas(this.toneladas())}${ensacado}. Ingrese la cantidad y el sistema calcula cuánto pesa cada bigbag.`;
  });

  protected readonly cuenta = computed(() => {
    const { cantidad, peso, recalcular } = this.valores();
    const n = Number.parseInt(cantidad.trim(), 10);
    if (!(n > 0)) {
      return { tipo: 'base', valor: 0, cantidad: 0, diferencia: 0 } as const;
    }
    if (!recalcular) {
      const pendiente = this.pendiente();
      return pendiente > 0
        ? ({ tipo: 'estimado', valor: pendiente / n, cantidad: n, diferencia: 0 } as const)
        : ({ tipo: 'ya-ensacado', valor: 0, cantidad: n, diferencia: 0 } as const);
    }
    const p = Number(peso.trim().replace(',', '.'));
    if (!(p > 0)) {
      return { tipo: 'falta-peso', valor: 0, cantidad: n, diferencia: 0 } as const;
    }
    const total = this.previo() + n * p;
    return {
      tipo: 'recalculado',
      valor: total,
      cantidad: n,
      diferencia: total - Number(this.toneladas() ?? 0),
    } as const;
  });

  ngOnInit(): void {
    const grupo = this.grupo();
    this.valores.set(grupo.getRawValue());
    grupo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.valores.set(grupo.getRawValue()));
  }
}
