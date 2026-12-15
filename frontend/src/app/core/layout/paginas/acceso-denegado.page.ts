import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';

/**
 * Pantalla a la que lleva una ruta forzada fuera del rol (HU-M01-03 CA02). El servidor
 * rechaza igual la operación con su 403.
 */
@Component({
  selector: 'app-acceso-denegado',
  standalone: true,
  imports: [RouterLink, MatButtonModule, EstadoVacioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './acceso-denegado.page.html',
})
export class AccesoDenegadoPage {}
