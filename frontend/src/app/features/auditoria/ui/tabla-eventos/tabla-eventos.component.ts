import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';

import { Evento } from '@models/evento.model';
import {
  InsigniaEstadoComponent,
  TonoInsignia,
} from '@shared/components/insignia-estado/insignia-estado.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import {
  escribirOperacionDelEvento,
  escribirUsuarioDelEvento,
  textoRegistro,
  tonoDeAccion,
} from '@shared/utils/presentacion-evento';

/**
 * Eventos del más reciente al más antiguo, con su entidad, su referencia y su autor
 * (HU-M09-03 CA01). Presentacional: el orden es el del servidor, y abrir un evento lo decide la
 * página (`abrirEvento`).
 */
@Component({
  selector: 'app-tabla-eventos',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatTableModule, FechaLimaPipe, InsigniaEstadoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabla-eventos.component.html',
  styleUrl: './tabla-eventos.component.scss',
})
export class TablaEventosComponent {
  readonly eventos = input.required<readonly Evento[]>();
  /** El evento cuyo detalle pidió ver el usuario. */
  readonly abrirEvento = output<Evento>();

  // 1. Datos que muestra la tabla
  protected readonly columnas: readonly string[] = ['fecha', 'usuario', 'accion', 'registro', 'detalle'];

  // 5. Textos y preguntas que usa la vista
  /** El tono acompaña al texto de la acción, nunca lo reemplaza (RNF-M07-11). */
  protected elegirTonoDeLaAccion(evento: Evento): TonoInsignia {
    return tonoDeAccion(evento.accion);
  }

  protected escribirAutor(evento: Evento): string {
    return escribirUsuarioDelEvento(evento); // null → 'Sin sesión'
  }

  protected escribirOperacion(evento: Evento): string | null {
    return escribirOperacionDelEvento(evento); // 'CORRECCION' → 'Corrección'
  }

  protected escribirRegistroAfectado(evento: Evento): string {
    return textoRegistro(evento); // 'Ingreso · ING-2026-00331'
  }

  /** Para el lector de pantalla: 12 → «Ver el detalle del evento 12». */
  protected describirBotonDeDetalle(evento: Evento): string {
    return `Ver el detalle del evento ${evento.id}`;
  }
}
