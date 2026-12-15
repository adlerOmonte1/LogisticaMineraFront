import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface DatosConfirmacion {
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  /** Acción que cambia el estado de un registro: el botón se pinta como advertencia. */
  advertencia?: boolean;
}

/** Confirmación de una acción. Devuelve `true` al confirmar. */
@Component({
  selector: 'app-dialogo-confirmacion',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialogo-confirmacion.component.html',
})
export class DialogoConfirmacionComponent {
  protected readonly confirmacion = inject<DatosConfirmacion>(MAT_DIALOG_DATA);

  /** Una acción que cambia el estado de un registro (anular, dar de baja) se confirma en rojo. */
  protected readonly colorDelBotonConfirmar = this.elegirColorDelBotonConfirmar();

  private elegirColorDelBotonConfirmar(): 'warn' | 'primary' {
    if (this.confirmacion.advertencia) {
      return 'warn';
    }
    return 'primary';
  }
}
