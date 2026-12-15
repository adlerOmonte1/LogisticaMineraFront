import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';

import { TipoMineral } from '@models/tipo-mineral.model';
import {
  FormularioTipoMineralComponent,
  ValorTipoMineral,
} from '../components/formulario-tipo-mineral/formulario-tipo-mineral.component';
import { DatosDialogoEnvio, DialogoEnvioBase } from './dialogo-envio.base';

export interface DatosDialogoTipoMineral extends DatosDialogoEnvio<ValorTipoMineral, TipoMineral> {
  tipoMineral: TipoMineral | null;
  /** Alta desde el registro: el código es opcional (HU-M02-02 CA07). */
  desdeRegistro?: boolean;
  textoEnviar?: string;
}

/** Alta o edición de un tipo de mineral en un diálogo, desde el catálogo o desde el registro. */
@Component({
  selector: 'app-dialogo-tipo-mineral',
  standalone: true,
  imports: [MatDialogModule, FormularioTipoMineralComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialogo-tipo-mineral.component.html',
})
export class DialogoTipoMineralComponent extends DialogoEnvioBase<
  ValorTipoMineral,
  TipoMineral,
  DatosDialogoTipoMineral
> {}
