import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { ErrorApi } from '@models/error-api.model';

/** Mensaje general de un rechazo del servidor, literal, sobre el formulario o la lista. */
@Component({
  selector: 'app-aviso-error',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './aviso-error.component.html',
  styleUrl: './aviso-error.component.scss',
})
export class AvisoErrorComponent {
  readonly error = input<ErrorApi | null>(null);
}
