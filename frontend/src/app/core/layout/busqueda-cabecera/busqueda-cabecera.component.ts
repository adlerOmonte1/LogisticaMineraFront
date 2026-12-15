import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { ResultadoCabecera } from '@models/consulta.model';
import { ConsultaCabeceraApiService } from '../../consulta/consulta-cabecera-api.service';
import { NotificacionService } from '../../notificacion/notificacion.service';

/**
 * Búsqueda rápida de la cabecera (HU-M07-02 CA16 y CA17): el código de un ingreso, completo o con
 * sus dígitos finales, abre su detalle; cualquier otro texto lleva a la consulta con esa placa.
 * Quien decide qué es el texto es el servidor. En el teléfono se reduce a un acceso a la consulta.
 */
@Component({
  selector: 'app-busqueda-cabecera',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './busqueda-cabecera.component.html',
  styleUrl: './busqueda-cabecera.component.scss',
})
export class BusquedaCabeceraComponent {
  private readonly consultaCabeceraApi = inject(ConsultaCabeceraApiService);
  private readonly router = inject(Router);
  private readonly notificacion = inject(NotificacionService);

  // 1. Datos que muestra la pantalla
  /** Mientras el servidor responde, un segundo Enter no envía otra búsqueda. */
  protected readonly buscando = signal(false);
  protected readonly formulario = new FormGroup({ texto: new FormControl('', { nonNullable: true }) });

  // 4. Acciones del usuario
  /** Enter en la búsqueda: ' 00012 ' → pregunta al servidor por '00012'. Sin texto no hace nada. */
  protected buscarIngresoOPlaca(): void {
    const texto = this.formulario.controls.texto.value.trim();
    if (texto === '') {
      return;
    }
    if (this.buscando()) {
      return;
    }
    this.enviarBusquedaAlServidor(texto);
  }

  // 6. Comunicación con el servidor
  private enviarBusquedaAlServidor(texto: string): void {
    this.buscando.set(true);
    this.consultaCabeceraApi.buscarIngresoOPlacaPorTexto(texto).subscribe({
      next: (resultado) => {
        this.buscando.set(false);
        this.formulario.reset();
        this.abrirLaPantallaDelResultado(resultado);
      },
      error: (error: unknown) => {
        this.buscando.set(false);
        this.notificacion.mostrarRechazo(error);
      },
    });
  }

  /** Un ingreso → su detalle (`/consulta/ingresos/12`); una placa → la consulta con esa placa. */
  private abrirLaPantallaDelResultado(resultado: ResultadoCabecera): void {
    if (resultado.tipo === 'INGRESO') {
      void this.router.navigate(['/consulta/ingresos', resultado.id]);
      return;
    }
    void this.router.navigate(['/consulta'], { queryParams: { placa: resultado.placa } });
  }
}
