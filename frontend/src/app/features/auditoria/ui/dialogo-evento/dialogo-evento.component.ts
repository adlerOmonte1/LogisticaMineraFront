import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';

import { Evento } from '@models/evento.model';
import { CambiosEventoComponent } from '@shared/components/cambios-evento/cambios-evento.component';
import { InsigniaEstadoComponent } from '@shared/components/insignia-estado/insignia-estado.component';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import {
  escribirOperacionDelEvento,
  escribirUsuarioDelEvento,
  textoRegistro,
  tonoDeAccion,
} from '@shared/utils/presentacion-evento';

/**
 * Un evento completo: quién, cuándo, desde dónde, el motivo y, por campo, el antes y el después
 * (HU-M09-03 CA03, HU-M09-01 CA02 y CA07), con el enlace al ingreso que afecta. El lote no
 * tiene enlace hasta que exista su pantalla (FB5); sus ingresos relacionados sí.
 */
@Component({
  selector: 'app-dialogo-evento',
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogModule,
    RouterLink,
    CambiosEventoComponent,
    InsigniaEstadoComponent,
    FechaLimaPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialogo-evento.component.html',
  styleUrl: './dialogo-evento.component.scss',
})
export class DialogoEventoComponent {
  /** El evento que eligió el usuario en la tabla, tal como llegó del servidor. */
  protected readonly evento = inject<Evento>(MAT_DIALOG_DATA);

  // 2. Valores calculados a partir del evento
  protected readonly tonoDeLaAccion = computed(() => tonoDeAccion(this.evento.accion));
  protected readonly autorDelEvento = computed(() => escribirUsuarioDelEvento(this.evento)); // null → 'Sin sesión'
  protected readonly operacionDelEvento = computed(() => escribirOperacionDelEvento(this.evento)); // 'Corrección'
  protected readonly registroAfectado = computed(() => textoRegistro(this.evento)); // 'Ingreso · ING-2026-00331'

  /** El evento de un ingreso enlaza al ingreso: su id (331); de otra entidad, `null`. */
  protected readonly idDelIngreso = computed(() => {
    if (this.evento.entidad !== 'Ingreso') {
      return null;
    }
    return this.evento.id_entidad;
  });

  /** «ING-2026-00331»; si el servidor no resolvió la referencia, «#331». */
  protected readonly nombreDelIngreso = computed(() => {
    if (this.evento.referencia !== null) {
      return this.evento.referencia;
    }
    return `#${this.idDelIngreso()}`;
  });

  /** Los ingresos que un evento de lote afecta (RS-M09-13), sin repetir el del propio evento. */
  protected readonly ingresosRelacionados = computed(() =>
    this.evento.ingresos_relacionados.filter((idRelacionado) => idRelacionado !== this.idDelIngreso()),
  );

  /** Hay a dónde ir si el evento es de un ingreso o afecta a otros ingresos. */
  protected readonly hayIngresosParaAbrir = computed(
    () => this.idDelIngreso() !== null || this.ingresosRelacionados().length > 0,
  );
}
