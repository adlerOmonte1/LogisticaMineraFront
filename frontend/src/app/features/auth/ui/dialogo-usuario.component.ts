import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';

import { UsuarioDetalle } from '@models/usuario.model';
import { DatosDialogoEnvio, DialogoEnvioBase } from '@shared/dialogos/dialogo-envio.base';
import {
  FormularioUsuarioComponent,
  ValorFormularioUsuario,
} from './formulario-usuario/formulario-usuario.component';

export interface DatosDialogoUsuario extends DatosDialogoEnvio<ValorFormularioUsuario, UsuarioDetalle> {
  usuario: UsuarioDetalle | null;
}

@Component({
  selector: 'app-dialogo-usuario',
  standalone: true,
  imports: [MatDialogModule, FormularioUsuarioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialogo-usuario.component.html',
})
export class DialogoUsuarioComponent extends DialogoEnvioBase<
  ValorFormularioUsuario,
  UsuarioDetalle,
  DatosDialogoUsuario
> {}
