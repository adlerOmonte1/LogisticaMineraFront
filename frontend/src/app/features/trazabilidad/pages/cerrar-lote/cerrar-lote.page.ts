import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { filter, forkJoin } from 'rxjs';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { ErrorApi } from '@models/error-api.model';
import { CodigoDestino, DestinoCatalogo, Lote, ResumenLote } from '@models/lote.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EnvioFormulario } from '@shared/formularios/envio-formulario';
import { ErrorCampoPipe } from '@shared/pipes/error-campo.pipe';
import { comoErrorApi } from '@shared/utils/errores';
import { CatalogoRecorridoApiService } from '../../data-access/catalogo-recorrido-api.service';
import { LotesApiService } from '../../data-access/lotes-api.service';
import { ResumenCierreComponent } from '../../ui/resumen-cierre/resumen-cierre.component';

/**
 * Cerrar un lote con su destino (HU-M06-05), solo el Administrador. La pantalla es la
 * confirmación: muestra el resumen con la diferencia como estimación (CA06) y, al cerrar, pide
 * una confirmación final. Con pendientes o sin destino responde el servidor con su mensaje
 * literal (CA02, CA03); el cliente no los anticipa.
 */
@Component({
  selector: 'app-cerrar-lote',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    AvisoErrorComponent,
    EncabezadoPaginaComponent,
    ErrorCampoPipe,
    ResumenCierreComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cerrar-lote.page.html',
})
export class CerrarLotePage {
  readonly id = input.required<string>();

  private readonly api = inject(LotesApiService);
  private readonly catalogoApi = inject(CatalogoRecorridoApiService);
  private readonly dialogos = inject(DialogosService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  protected readonly lote = signal<Lote | null>(null);
  protected readonly resumen = signal<ResumenLote | null>(null);
  protected readonly destinos = signal<DestinoCatalogo[]>([]);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal<ErrorApi | null>(null);
  protected readonly envio = new EnvioFormulario();

  protected readonly formulario = new FormGroup({
    destino: new FormControl<CodigoDestino | null>(null),
    observacion: new FormControl('', { nonNullable: true }),
  });

  /** Un lote ya cerrado no ofrece cerrar otra vez (HU-M06-05 CA04). */
  protected readonly cerrable = computed(() => this.lote()?.estado === 'EN_RECORRIDO');

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.cargar(id));
    });
  }

  protected cerrar(): void {
    const lote = this.lote();
    if (!lote) {
      return;
    }
    const { destino, observacion } = this.formulario.getRawValue();
    const nombreDestino = this.destinos().find((d) => d.codigo === destino)?.nombre;
    this.dialogos
      .pedirConfirmacion({
        titulo: `¿Cerrar ${lote.nombre}?`,
        mensaje: nombreDestino
          ? `El lote queda cerrado con destino «${nombreDestino}» y ya no admite cambios.`
          : 'El lote queda cerrado y ya no admite cambios.',
        textoConfirmar: 'Cerrar lote',
        advertencia: true,
      })
      .pipe(filter(Boolean))
      .subscribe(() =>
        this.envio.ejecutar(
          this.api.cerrar(lote.id, { destino, observacion: observacion.trim() }),
          (respuesta) => {
            if (respuesta.mensaje) {
              this.notificacion.mostrarExito(respuesta.mensaje);
            }
            void this.router.navigate(['/lotes', lote.id]);
          },
          this.formulario,
        ),
      );
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({
      lote: this.api.obtener(id),
      resumen: this.api.resumen(id),
      catalogo: this.catalogoApi.catalogo(),
    }).subscribe({
      next: ({ lote, resumen, catalogo }) => {
        this.lote.set(lote);
        this.resumen.set(resumen);
        this.destinos.set(catalogo.destinos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.errorCarga.set(comoErrorApi(error));
        this.cargando.set(false);
      },
    });
  }
}
