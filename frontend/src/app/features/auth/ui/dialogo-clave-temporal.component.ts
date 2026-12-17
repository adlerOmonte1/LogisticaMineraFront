import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { ClaveTemporal } from '@models/usuario.model';

/**
 * Muestra la contraseña temporal **una sola vez** (HU-M01-02 CA08). Al cerrar el diálogo no
 * queda en ningún estado del cliente.
 */
@Component({
  selector: 'app-dialogo-clave-temporal',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialogo-clave-temporal.component.html',
  styleUrl: './dialogo-clave-temporal.component.scss',
})
export class DialogoClaveTemporalComponent {
  protected readonly claveTemporal = inject<ClaveTemporal>(MAT_DIALOG_DATA);
  private readonly portapapeles = inject(Clipboard);
  protected readonly copiada = signal(false);
  /** Cuando se confirma la copia, se muestra check. */
  protected readonly iconoCopia = computed(() => (this.copiada() ? 'check' : 'content_copy'));
  /** Si falla la copia, el botón sigue diciendo «Copiar». */
  protected readonly textoCopia = computed(() => (this.copiada() ? 'Copiada' : 'Copiar'));

  copiar(): void {
    this.copiada.set(this.portapapeles.copy(this.claveTemporal.clave_temporal));
  }
}
