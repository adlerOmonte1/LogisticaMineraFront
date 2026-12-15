import { ComponentType } from '@angular/cdk/portal';
import { Injectable, Injector, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';

import {
  DatosConfirmacion,
  DialogoConfirmacionComponent,
} from '@shared/components/dialogo-confirmacion/dialogo-confirmacion.component';

const ANCHO_DIALOGO = '560px';
const ANCHO_PANEL = '460px';

/**
 * Apertura uniforme de diálogos: mismo ancho, foco y cierre en toda la aplicación. Su aspecto (borde
 * dorado, título grande, hoja que sube en el teléfono) está en `src/styles/componentes/_dialogos.scss`
 * y en `_panel-lateral.scss`, según la clase que pone cada método (D-F47).
 */
@Injectable({ providedIn: 'root' })
export class DialogosService {
  private readonly dialogo = inject(MatDialog);
  private readonly injector = inject(Injector);

  abrir<C, D, R>(componente: ComponentType<C>, datos: D): Observable<R | undefined> {
    return this.dialogo
      .open<C, D, R>(componente, {
        data: datos,
        width: ANCHO_DIALOGO,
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
  abrirLateral<C, D, R>(componente: ComponentType<C>, datos: D): Observable<R | undefined> {
    return this.dialogo
      .open<C, D, R>(componente, {
        data: datos,
        width: ANCHO_PANEL,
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

  confirmar(datos: DatosConfirmacion): Observable<boolean> {
    return this.abrir<DialogoConfirmacionComponent, DatosConfirmacion, boolean>(
      DialogoConfirmacionComponent,
      datos,
    ).pipe(map((respuesta) => respuesta === true));
  }
}
