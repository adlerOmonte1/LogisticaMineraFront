import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Aviso visible mientras el navegador no tiene red. */
@Component({
  selector: 'app-franja-conexion',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './franja-conexion.component.html',
  styleUrl: './franja-conexion.component.scss',
})
export class FranjaConexionComponent {
  readonly enLinea = input.required<boolean>();
}
