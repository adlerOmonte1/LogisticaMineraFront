import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { UsuarioSesion } from '@models/usuario.model';
import { EtiquetaRolPipe } from '@shared/pipes/etiqueta-rol.pipe';
import { escribirNombreDelUsuario } from '@shared/utils/textos';

/** Menú del usuario de la cabecera: quién es, cambiar contraseña y cerrar sesión. Solo muestra. */
@Component({
  selector: 'app-menu-usuario',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatDividerModule, EtiquetaRolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menu-usuario.component.html',
  styleUrl: './menu-usuario.component.scss',
})
export class MenuUsuarioComponent {
  readonly usuario = input.required<UsuarioSesion>();
  readonly puedeCambiarClave = input(true);
  readonly cambiarClave = output<void>();
  readonly cerrarSesion = output<void>();

  // 2. Valores calculados
  /** 'Rosa Palomino', o su usuario si no tiene nombre completo. */
  protected readonly nombreDelUsuario = computed(() => escribirNombreDelUsuario(this.usuario()));
}
