import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';

/** Lo que la ruta de una pantalla pendiente le pasa a la página (ver `rutas-pendientes.ts`). */
export interface ContenidoDePantallaPendiente {
  titulo: string;
  fase: string;
}

/**
 * Pantalla de una fase posterior del plan. Mantiene el menú de cada rol completo desde FB1
 * —lo exige HU-M01-03 CA01— sin mostrar una ruta rota. Se reemplaza al construir su fase.
 */
@Component({
  selector: 'app-pantalla-pendiente',
  standalone: true,
  imports: [RouterLink, MatButtonModule, EncabezadoPaginaComponent, EstadoVacioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pantalla-pendiente.page.html',
})
export class PantallaPendientePage {
  // Llegan del `data` de la ruta, con los mismos nombres: así los entrega Angular a la página.
  readonly titulo = input.required<string>();
  readonly fase = input.required<string>();

  // 2. Valores calculados
  /** 'FB8' → 'Esta pantalla se construye en la fase FB8'. */
  protected readonly mensajeDeLaFase = computed(() => `Esta pantalla se construye en la fase ${this.fase()}`);
}
