import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { EntradaNavegacion, GrupoNavegacion, elegirComoSeMarcaActiva } from '../navegacion';

/**
 * Barra lateral oscura con las secciones del menú del rol. Solo muestra: el armazón decide qué
 * entradas van y qué pasa al navegar.
 *
 * Fija al lado (tableta y escritorio), hasta 1100 px de ancho se reduce a un riel de íconos, como
 * la maqueta; los textos siguen ahí para el lector de pantalla. En el teléfono flota completa.
 */
@Component({
  selector: 'app-menu-lateral',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menu-lateral.component.html',
  styleUrl: './menu-lateral.component.scss',
})
export class MenuLateralComponent {
  readonly grupos = input.required<GrupoNavegacion[]>();
  readonly accionPrincipal = input<EntradaNavegacion | null>(null);
  /** `true` en tableta y escritorio: el menú queda al lado del contenido y puede ser riel. */
  readonly fijoAlLado = input(true);
  readonly navego = output<void>();

  // 5. Textos y preguntas que usa la vista
  protected readonly elegirComoSeMarcaActiva = elegirComoSeMarcaActiva;
}
