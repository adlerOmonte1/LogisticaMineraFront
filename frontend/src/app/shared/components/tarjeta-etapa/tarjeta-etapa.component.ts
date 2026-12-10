import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { EstadoEtapa } from '@models/trazabilidad.model';
import { FechaLimaPipe } from '../../pipes/fecha-lima.pipe';

type TonoPildora = 'verde' | 'azul' | 'gris';

const PRESENTACION: Readonly<Record<EstadoEtapa, { texto: string; tono: TonoPildora }>> = {
  hecha: { texto: 'Completada', tono: 'verde' },
  siguiente: { texto: 'Siguiente etapa', tono: 'azul' },
  espera: { texto: 'Espera el inicio del recorrido', tono: 'gris' },
  pendiente: { texto: 'Pendiente', tono: 'gris' },
};

/**
 * Una etapa del recorrido en su tarjeta, como `.stage` de la maqueta: número o marca, nombre,
 * su estado **en texto** (no solo color, RNF-M07-11), quién la registró y cuándo, y, si el
 * servidor la ofrece, el botón para registrarla. Lo propio de una etapa (horas de molienda)
 * entra por `ng-content`. Presentacional.
 */
@Component({
  selector: 'app-tarjeta-etapa',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, FechaLimaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="etapa"
      [class.etapa--hecha]="estado() === 'hecha'"
      [class.etapa--siguiente]="estado() === 'siguiente'"
      data-prueba="etapa"
      [attr.data-estado]="estado()"
      [attr.data-completada]="estado() === 'hecha'"
    >
      <div class="etapa__cabecera">
        <span class="etapa__marca" aria-hidden="true">
          @if (estado() === 'hecha') {
            <mat-icon>check</mat-icon>
          } @else if (numero() !== null) {
            {{ numero() }}
          } @else {
            <mat-icon>{{ icono() }}</mat-icon>
          }
        </span>
        <h3 class="etapa__nombre" data-prueba="etapa-nombre">{{ nombre() }}</h3>
      </div>
      <span [class]="'pildora pildora--' + presentacion().tono">
        <i aria-hidden="true"></i>
        <span data-prueba="etapa-estado">{{ presentacion().texto }}</span>
      </span>
      @if (estado() === 'hecha') {
        <p class="etapa__registro">
          <span class="monoespaciado" data-prueba="etapa-fecha">{{ fecha() | fechaLima }}</span
          >,
          <span data-prueba="etapa-usuario">{{ usuario() }}</span>
        </p>
      } @else if (descripcion()) {
        <p class="etapa__registro">{{ descripcion() }}</p>
      }
      <ng-content />
      @if (observacion()) {
        <p class="etapa__observacion">{{ observacion() }}</p>
      }
      @if (textoAccion(); as texto) {
        <button
          mat-flat-button
          color="primary"
          type="button"
          class="etapa__accion"
          data-prueba="siguiente"
          (click)="accionar.emit()"
        >
          {{ texto }}
        </button>
      }
    </article>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .etapa {
      height: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface);
    }
    .etapa--hecha {
      border-top: 3px solid var(--green);
    }
    .etapa--siguiente {
      border: 1px solid var(--gold);
      border-top: 3px solid var(--gold);
      background: color-mix(in srgb, var(--gold) 5%, var(--surface));
    }
    .etapa__cabecera {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .etapa__marca {
      width: 30px;
      height: 30px;
      flex: none;
      display: grid;
      place-items: center;
      border-radius: 3px;
      font: 700 14px var(--font-d);
      background: var(--fill-2);
      color: var(--label-2);
    }
    .etapa__marca mat-icon {
      width: 16px;
      height: 16px;
      font-size: 16px;
    }
    .etapa--hecha .etapa__marca {
      background: var(--green);
      color: #fff;
    }
    .etapa--siguiente .etapa__marca {
      background: var(--gold);
      color: var(--ink);
    }
    .etapa__nombre {
      margin: 0;
      font: 600 16px var(--font-d);
      letter-spacing: 0.01em;
    }
    .etapa__registro {
      margin: 0;
      font-size: 13px;
      color: var(--label-2);
    }
    .etapa__observacion {
      margin: 0;
      font-size: 12px;
      color: var(--label-3);
    }
    .pildora {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 8px;
      border: 1px solid transparent;
      border-radius: 3px;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.45;
      white-space: nowrap;
    }
    .pildora i {
      width: 7px;
      height: 7px;
      border-radius: 1px;
      background: currentColor;
    }
    .pildora--verde {
      color: var(--green);
      background: color-mix(in srgb, var(--green) 11%, transparent);
      border-color: color-mix(in srgb, var(--green) 22%, transparent);
    }
    .pildora--azul {
      color: var(--blue);
      background: color-mix(in srgb, var(--blue) 10%, transparent);
      border-color: color-mix(in srgb, var(--blue) 22%, transparent);
    }
    .pildora--gris {
      color: var(--gray);
      background: var(--fill);
      border-color: var(--stroke);
    }
    .etapa__accion {
      min-height: var(--altura-toque);
    }
  `,
})
export class TarjetaEtapaComponent {
  readonly nombre = input.required<string>();
  readonly estado = input.required<EstadoEtapa>();
  /** Posición en la ruta; sin ella se muestra un icono. */
  readonly numero = input<number | null>(null);
  readonly icono = input('schedule');
  readonly fecha = input<string | null>(null);
  readonly usuario = input<string | null>(null);
  readonly observacion = input<string | null>(null);
  /** Texto bajo el estado cuando aún no está hecha. */
  readonly descripcion = input<string | null>(null);
  /** Con texto, se ofrece el botón que registra la etapa. */
  readonly textoAccion = input<string | null>(null);

  readonly accionar = output<void>();

  protected readonly presentacion = computed(() => PRESENTACION[this.estado()]);
}
