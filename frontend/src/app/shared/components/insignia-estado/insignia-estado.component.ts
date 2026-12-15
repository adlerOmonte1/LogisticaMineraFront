import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type TonoInsignia = 'exito' | 'aviso' | 'error' | 'informativo' | 'neutro';

const ICONO_POR_TONO: Readonly<Record<TonoInsignia, string>> = {
  exito: 'check_circle',
  aviso: 'schedule',
  error: 'cancel',
  informativo: 'info', // el nombre del ícono de Material
  neutro: 'remove_circle_outline',
};

/**
 * Estado de un registro (activo, inactivo, pendiente de destare, anulado…). Lleva icono y
 * texto, nunca solo color (RNF-M04-09, RNF-M07-11).
 */
@Component({
  selector: 'app-insignia-estado',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './insignia-estado.component.html',
  styleUrl: './insignia-estado.component.scss',
})
export class InsigniaEstadoComponent {
  readonly texto = input.required<string>();
  readonly tono = input<TonoInsignia>('neutro');
  readonly icono = input<string | null>(null);

  readonly iconoVisible = computed(() => this.icono() ?? ICONO_POR_TONO[this.tono()]);
}
