import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

export interface Pestana {
  ruta: string;
  etiqueta: string;
}

/** Pestañas que son rutas hijas: cada pestaña tiene su URL y se puede enlazar directo. */
@Component({
  selector: 'app-pestanas-ruta',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatTabsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pestanas-ruta.component.html',
  styleUrl: './pestanas-ruta.component.scss',
})
export class PestanasRutaComponent {
  readonly pestanas = input.required<readonly Pestana[]>();
  readonly etiqueta = input('Secciones');
}
