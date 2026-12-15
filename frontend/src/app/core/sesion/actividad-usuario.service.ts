import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import { RELOJ } from './reloj';

/** Lo que cuenta como trabajar: tocar la pantalla, hacer clic o escribir. */
const EVENTOS_DE_ACTIVIDAD = ['pointerdown', 'keydown', 'touchstart'] as const;

/**
 * Último momento en que el usuario tocó la pantalla o el teclado. Decide si la sesión se
 * renueva: el `access` es la ventana de inactividad del backend (D-F20).
 */
@Injectable({ providedIn: 'root' })
export class ActividadUsuarioService {
  private readonly reloj = inject(RELOJ);
  private momentoDeLaUltimaActividad = this.reloj();

  constructor() {
    const documento = inject(DOCUMENT);
    for (const evento of EVENTOS_DE_ACTIVIDAD) {
      documento.addEventListener(evento, () => this.registrarActividad(), { passive: true, capture: true });
    }
  }

  /** En milisegundos, como `Date.now()`. */
  get ultimaActividad(): number {
    return this.momentoDeLaUltimaActividad;
  }

  registrarActividad(): void {
    this.momentoDeLaUltimaActividad = this.reloj();
  }
}
