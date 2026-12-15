import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';

import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';
import { AvisosService } from '../../consulta/avisos.service';

/** Con más avisos que esto el contador dice «9+». */
const TOPE_DEL_CONTADOR = 9;

/** Lo que dice el panel si el servidor no manda su propio texto. */
const TEXTO_SIN_AVISOS = 'Sin avisos';

/**
 * Campana de avisos de la cabecera (HU-M07-04 CA06 a CA10): contador, panel y, en cada aviso, un
 * paso a la pantalla que lo resuelve. Los avisos los decide el servidor según el rol. Se piden al
 * abrir la sesión, al volver a la pestaña del navegador, tras cada navegación y al abrir el panel
 * (RNF-M07-16).
 */
@Component({
  selector: 'app-campana-avisos',
  standalone: true,
  imports: [MatBadgeModule, MatButtonModule, MatIconModule, MatMenuModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './campana-avisos.component.html',
  styleUrl: './campana-avisos.component.scss',
})
export class CampanaAvisosComponent {
  private readonly avisos = inject(AvisosService);

  // 1. Datos que muestra la pantalla
  protected readonly avisosPendientes = this.avisos.pendientes;
  protected readonly ultimaLecturaFallo = this.avisos.ultimaLecturaFallo;

  // 2. Valores calculados
  protected readonly cantidadDeAvisos = computed(() => this.avisosPendientes().length);
  protected readonly noHayAvisos = computed(() => this.cantidadDeAvisos() === 0);

  /** 3 avisos → '3'; 12 avisos → '9+'. */
  protected readonly textoDelContador = computed(() => {
    const cantidad = this.cantidadDeAvisos();
    if (cantidad > TOPE_DEL_CONTADOR) {
      return `${TOPE_DEL_CONTADOR}+`;
    }
    return String(cantidad);
  });

  /** Lo que lee el lector de pantalla: 'Avisos: 2 pendientes' o 'Avisos: nada pendiente'. */
  protected readonly etiquetaDeLaCampana = computed(() => {
    if (this.noHayAvisos()) {
      return 'Avisos: nada pendiente';
    }
    const pendientes = escribirCantidadEnSingularOPlural(this.cantidadDeAvisos(), 'pendiente', 'pendientes');
    return `Avisos: ${pendientes}`;
  });

  /** El texto del servidor (CA09), o 'Sin avisos' si no mandó ninguno. */
  protected readonly textoSinAvisos = computed(() => {
    const mensajeDelServidor = this.avisos.mensajeSinPendientes();
    if (mensajeDelServidor === null) {
      return TEXTO_SIN_AVISOS;
    }
    return mensajeDelServidor;
  });

  // 3. Al abrir y al cerrar la pantalla
  constructor() {
    // Al cerrar la sesión el armazón se destruye, y con él la campana: los avisos se olvidan.
    this.avisos.vigilarMientrasDureLaPantalla(inject(DestroyRef));
  }

  // 4. Acciones del usuario
  /** Al abrir el panel se piden de nuevo: lo pendiente pudo cambiar desde la última vez. */
  protected pedirAvisosAlAbrirElPanel(): void {
    this.avisos.pedirAvisosAlServidor();
  }
}
