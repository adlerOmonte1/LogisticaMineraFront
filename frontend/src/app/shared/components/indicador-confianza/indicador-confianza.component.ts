import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Confianza de una lectura del ticket. Un dato dudoso se distingue con icono, texto y el
 * aviso literal del servidor, no solo con color (HU-M04-01 CA02, RNF-M04-09). Sin lectura, el
 * campo queda vacío y editable (CA03).
 */
@Component({
  selector: 'app-indicador-confianza',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './indicador-confianza.component.html',
  styleUrl: './indicador-confianza.component.scss',
})
export class IndicadorConfianzaComponent {
  readonly confianza = input<number | string | null>(null);
  readonly dudoso = input(false);
  readonly aviso = input<string | null>(null);

  protected readonly porcentaje = computed(() => {
    const valor = this.confianza();
    return valor === null || valor === '' ? null : Math.round(Number(valor) * 100);
  });
}
