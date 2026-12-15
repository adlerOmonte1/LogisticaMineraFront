import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * Título de la pantalla con su descripción y, a la derecha, sus acciones (`ng-content`). Con
 * `volver`, encima del título el enlace a la pantalla de origen, como en la maqueta.
 */
@Component({
  selector: 'app-encabezado-pagina',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './encabezado-pagina.component.html',
  styleUrl: './encabezado-pagina.component.scss',
})
export class EncabezadoPaginaComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string | null>(null);
  /** Ruta de la pantalla de origen; sin ella no hay enlace. */
  readonly volver = input<string | null>(null);
  readonly textoVolver = input('Volver');
}
