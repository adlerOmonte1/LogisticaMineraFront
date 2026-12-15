import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Evento } from '@models/evento.model';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import {
  escribirOperacionDelEvento,
  escribirUsuarioDelEvento,
  tonoDeAccion,
} from '@shared/utils/presentacion-evento';
import { CambiosEventoComponent } from '../cambios-evento/cambios-evento.component';
import { EstadoVacioComponent } from '../estado-vacio/estado-vacio.component';
import { InsigniaEstadoComponent } from '../insignia-estado/insignia-estado.component';

/**
 * Los eventos de un ingreso en el orden que manda el servidor —cronológico, del primero al más
 * reciente—, con su autor, la acción en el texto del servidor, la operación que la distingue
 * (corrección, reversión, destare, paso del lote), el motivo y, por campo, el antes y el
 * después (HU-M09-02 CA01 a CA03). Presentacional: no pide nada ni ordena.
 */
@Component({
  selector: 'app-linea-eventos',
  standalone: true,
  imports: [FechaLimaPipe, CambiosEventoComponent, EstadoVacioComponent, InsigniaEstadoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './linea-eventos.component.html',
  styleUrl: './linea-eventos.component.scss',
})
export class LineaEventosComponent {
  readonly eventos = input.required<readonly Evento[]>();
  readonly mensajeVacio = input('No hay eventos para mostrar');

  protected tono(evento: Evento) {
    return tonoDeAccion(evento.accion);
  }

  protected operacion(evento: Evento): string | null {
    return escribirOperacionDelEvento(evento);
  }

  protected escribirAutor(evento: Evento): string {
    return escribirUsuarioDelEvento(evento);
  }
}
