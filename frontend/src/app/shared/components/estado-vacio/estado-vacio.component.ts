import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Lista sin resultados. El mensaje, cuando lo hay, es el que manda el servidor. */
@Component({
  selector: 'app-estado-vacio',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './estado-vacio.component.html',
  styleUrl: './estado-vacio.component.scss',
})
export class EstadoVacioComponent {
  readonly mensaje = input.required<string>();
  readonly icono = input('inbox');
}
