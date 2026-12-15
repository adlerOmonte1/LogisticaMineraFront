import { ComponentType } from '@angular/cdk/portal';
import { Injectable, Injector, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';

import {
  DatosConfirmacion,
  DialogoConfirmacionComponent,
} from '@shared/components/dialogo-confirmacion/dialogo-confirmacion.component';

const ANCHO_DEL_DIALOGO = '560px';
const ANCHO_DEL_PANEL_LATERAL = '460px';

/**
 * Apertura uniforme de diálogos: mismo ancho, foco y cierre en toda la aplicación. Su aspecto (borde
 * dorado, título grande, hoja que sube en el teléfono) está en `src/styles/componentes/_dialogos.scss`
 * y en `_panel-lateral.scss`, según la clase que pone cada método (D-F47).
 *
 * Cada método devuelve lo que el diálogo entrega al cerrarse, o `undefined` si se cerró sin elegir.
 * Los tipos son: `C`, el componente del diálogo; `D`, lo que recibe al abrirse; `R`, lo que devuelve.
 */
@Injectable({ providedIn: 'root' })
export class DialogosService {
  private readonly dialogo = inject(MatDialog);
  private readonly injector = inject(Injector);

  /** Diálogo al centro de la pantalla (`.modal` de la maqueta); en el teléfono sube como hoja. */
  abrirDialogo<C, D, R>(componente: ComponentType<C>, contenido: D): Observable<R | undefined> {
    return this.dialogo
      .open<C, D, R>(componente, {
        // eslint-disable-next-line id-denylist -- Material pide este nombre para lo que recibe el diálogo
        data: contenido,
        width: ANCHO_DEL_DIALOGO,
        maxWidth: '96vw',
        panelClass: 'dialogo-central',
        autoFocus: 'first-tabbable',
        injector: this.injector,
      })
      .afterClosed();
  }

  /**
   * Panel lateral, como `.overlay.side` de la maqueta: entra por la derecha a toda la altura y,
   * en el teléfono, ocupa el ancho de la pantalla. Para elegir de una lista larga.
   */
  abrirPanelLateral<C, D, R>(componente: ComponentType<C>, contenido: D): Observable<R | undefined> {
    return this.dialogo
      .open<C, D, R>(componente, {
        // eslint-disable-next-line id-denylist -- Material pide este nombre para lo que recibe el panel
        data: contenido,
        width: ANCHO_DEL_PANEL_LATERAL,
        maxWidth: '100vw',
        height: '100%',
        maxHeight: '100vh',
        position: { right: '0', top: '0' },
        panelClass: 'panel-lateral',
        autoFocus: 'first-tabbable',
        injector: this.injector,
      })
      .afterClosed();
  }

  /** «¿Seguro?»: `true` solo si el usuario confirma; cerrar o cancelar da `false`. */
  pedirConfirmacion(confirmacion: DatosConfirmacion): Observable<boolean> {
    return this.abrirDialogo<DialogoConfirmacionComponent, DatosConfirmacion, boolean>(
      DialogoConfirmacionComponent,
      confirmacion,
    ).pipe(map((respuesta) => respuesta === true));
  }
}
