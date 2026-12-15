import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { CambioEvento } from '@models/evento.model';
import { etiquetaCampo, textoValor } from '@shared/utils/presentacion-evento';

/**
 * Qué cambió en un evento: por campo, el valor anterior y el nuevo (HU-M09-02 CA02,
 * HU-M09-03 CA03). Presentacional. Los textos «Antes» y «Después» van escritos, no solo
 * sugeridos por posición o color.
 */
@Component({
  selector: 'app-cambios-evento',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cambios-evento.component.html',
  styleUrl: './cambios-evento.component.scss',
})
export class CambiosEventoComponent {
  readonly cambios = input.required<readonly CambioEvento[]>();

  protected nombre(cambio: CambioEvento): string {
    return etiquetaCampo(cambio.campo);
  }

  protected texto(valor: unknown): string {
    return textoValor(valor);
  }
}
