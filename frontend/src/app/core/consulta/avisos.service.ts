import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter, fromEvent, merge, of } from 'rxjs';

import { Aviso } from '@models/consulta.model';
import { ConsultaCabeceraApiService } from './consulta-cabecera-api.service';

/**
 * Avisos de lo pendiente (campana de la cabecera). Se calculan en el servidor al consultarse y
 * ya vienen filtrados por el rol (HU-M07-04 CA08): el cliente no decide qué mostrar. Cada pedido
 * cancela el anterior, así que una respuesta lenta no pisa a una reciente.
 */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private readonly consultaCabeceraApi = inject(ConsultaCabeceraApiService);
  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);
  private pedidoEnCurso: Subscription | null = null;

  // 1. Datos que muestra la campana
  readonly pendientes = signal<readonly Aviso[]>([]);
  /** Texto del servidor cuando no hay nada pendiente: 'No hay nada pendiente' (CA09). */
  readonly mensajeSinPendientes = signal<string | null>(null);
  readonly cargando = signal(false);
  /** `true` si la última lectura falló: los avisos mostrados pueden estar desactualizados. */
  readonly ultimaLecturaFallo = signal(false);

  // 4. Acciones
  /**
   * Pide los avisos ahora y otra vez cada vez que pueden haber cambiado (RNF-M07-16): tras cada
   * navegación —un registro o un destare propio termina navegando— y al volver a la pestaña del
   * navegador. Cuando se cierra la pantalla que lo pidió (el armazón, al cerrar la sesión), deja de
   * hacerlo y olvida los avisos, para que no quede nada del usuario anterior.
   */
  vigilarMientrasDureLaPantalla(alCerrarLaPantalla: DestroyRef): void {
    // `merge` junta en uno los tres momentos de pedir: ahora (`of(null)`), cada navegación
    // terminada y cada vuelta a la pestaña. Con `filter` se descartan los que no sirven.
    const navegacionesTerminadas = this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
    );
    const vueltasALaPestana = fromEvent(this.documento, 'visibilitychange').pipe(
      filter(() => this.documento.visibilityState === 'visible'),
    );
    const vigilancia = merge(of(null), navegacionesTerminadas, vueltasALaPestana).subscribe(() =>
      this.pedirAvisosAlServidor(),
    );
    alCerrarLaPantalla.onDestroy(() => {
      vigilancia.unsubscribe();
      this.olvidarAvisosDelUsuario();
    });
  }

  /** Al cerrar la sesión no debe quedar nada del usuario anterior. */
  olvidarAvisosDelUsuario(): void {
    this.cancelarPedidoEnCurso();
    this.pendientes.set([]);
    this.mensajeSinPendientes.set(null);
    this.ultimaLecturaFallo.set(false);
    this.cargando.set(false);
  }

  // 6. Comunicación con el servidor
  pedirAvisosAlServidor(): void {
    this.cancelarPedidoEnCurso();
    this.cargando.set(true);
    this.pedidoEnCurso = this.consultaCabeceraApi.obtenerAvisosPendientes().subscribe({
      next: (respuesta) => {
        this.pendientes.set(respuesta.avisos);
        this.mensajeSinPendientes.set(respuesta.mensaje);
        this.ultimaLecturaFallo.set(false);
        this.cargando.set(false);
      },
      error: () => {
        // Se conserva lo que había: un fallo pasajero no vacía la campana.
        this.ultimaLecturaFallo.set(true);
        this.cargando.set(false);
      },
    });
  }

  private cancelarPedidoEnCurso(): void {
    if (this.pedidoEnCurso !== null) {
      this.pedidoEnCurso.unsubscribe();
      this.pedidoEnCurso = null;
    }
  }
}
