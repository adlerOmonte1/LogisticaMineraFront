import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { ACCION_PRINCIPAL, EntradaNavegacion, elegirComoSeMarcaActiva } from '../navegacion';

/**
 * Navegación inferior del teléfono, alcanzable con el pulgar (RNF-M03-07): Inicio, Ingresos,
 * Registrar al centro, Trazabilidad y Consulta (docs/pantallas.md §3). Solo muestra: el armazón
 * decide qué entradas van.
 */
@Component({
  selector: 'app-barra-inferior',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './barra-inferior.component.html',
  styleUrl: './barra-inferior.component.scss',
})
export class BarraInferiorComponent {
  readonly entradas = input.required<EntradaNavegacion[]>();

  // 5. Textos y preguntas que usa la vista
  protected readonly elegirComoSeMarcaActiva = elegirComoSeMarcaActiva;

  /** El registro va destacado al centro, como el botón dorado de la maqueta. */
  protected esLaAccionPrincipal(entrada: EntradaNavegacion): boolean {
    return entrada.ruta === ACCION_PRINCIPAL.ruta;
  }
}
