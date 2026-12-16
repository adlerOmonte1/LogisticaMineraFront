import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';

import { DEFINICION_PERMISOS } from '@core/autorizacion/permisos';
import { ETIQUETA_ROL, ROLES } from '@models/rol.model';

/**
 * Matriz de solo lectura «función × rol» (HU-M01-03). Se dibuja con la misma tabla que usan
 * el menú y los guards, que es la lectura de `permissions.py`: los roles no se editan aquí.
 */
@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [MatTableModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './permisos.page.html',
  styleUrl: './permisos.page.scss',
})
export class PermisosPage {
  protected readonly permisos = DEFINICION_PERMISOS;
  protected readonly roles = ROLES;
  protected readonly etiquetaRol = ETIQUETA_ROL;
  protected readonly columnas = ['funcion', ...ROLES];
}
