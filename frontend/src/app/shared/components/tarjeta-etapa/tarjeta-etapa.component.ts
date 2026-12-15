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
  templateUrl: './tarjeta-etapa.component.html',
  styleUrl: './tarjeta-etapa.component.scss',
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
