import { Injectable, Injector, inject } from '@angular/core';
import type { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';

import { esErrorApi } from '@models/error-api.model';

/** Cuánto queda a la vista cada aviso: el de error, más tiempo, para alcanzar a leerlo. */
const DURACION_DEL_AVISO_DE_EXITO_MS = 4000;
const DURACION_DEL_AVISO_DE_ERROR_MS = 7000;

/**
 * Avisos breves. Los mensajes de éxito del dominio llegan del servidor (`mensaje`) y se pasan
 * tal cual; los errores de un campo no van aquí, sino junto al campo.
 *
 * El snackbar de Material se carga en diferido: el interceptor de errores depende de este
 * servicio y, si lo importara directamente, el snackbar entraría en el bundle inicial.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly injector = inject(Injector);
  private snackBarDiferido: Promise<MatSnackBar> | null = null;

  mostrarExito(mensaje: string): void {
    void this.abrirAviso(mensaje, { duration: DURACION_DEL_AVISO_DE_EXITO_MS, panelClass: 'aviso-exito' });
  }

  mostrarError(mensaje: string): void {
    void this.abrirAviso(mensaje, {
      duration: DURACION_DEL_AVISO_DE_ERROR_MS,
      panelClass: 'aviso-error',
      politeness: 'assertive',
    });
  }

  /**
   * Rechazo de una acción sobre una lista (desactivar, reactivar…): muestra el mensaje
   * literal de un 400, 404 o 409. El 403, la red y el 5xx ya los avisó el interceptor, así que
   * aquí no se repiten.
   */
  mostrarRechazo(error: unknown): void {
    if (!esErrorApi(error)) {
      return;
    }
    const yaLoAvisoElInterceptor = error.esDeRed || error.status === 403 || error.status >= 500;
    if (!yaLoAvisoElInterceptor) {
      this.mostrarError(error.mensaje);
    }
  }

  private async abrirAviso(mensaje: string, configuracion: MatSnackBarConfig): Promise<void> {
    const snackBar = await this.obtenerSnackBarDiferido();
    snackBar.open(mensaje, 'Cerrar', configuracion);
  }

  /** La primera vez descarga el módulo del snackbar; las siguientes, reutiliza el mismo. */
  private obtenerSnackBarDiferido(): Promise<MatSnackBar> {
    if (this.snackBarDiferido === null) {
      this.snackBarDiferido = import('@angular/material/snack-bar').then((modulo) =>
        this.injector.get(modulo.MatSnackBar),
      );
    }
    return this.snackBarDiferido;
  }
}
