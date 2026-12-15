import { DestroyRef, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

import { ErrorApi } from '@models/error-api.model';
import { comoErrorApi } from '@shared/utils/errores';

/**
 * Un pedido al servidor de una pantalla, con lo que la vista necesita mostrar: la respuesta, si
 * está cargando y el error. Es la primera de las tres formas de traer datos (Regla 6 de
 * `codigo-legible`, D-F49).
 *
 * Por qué existe: si el usuario cambia de mes dos veces seguidas, salen dos pedidos. Si el primero
 * tarda más, su respuesta llegaría al final y la pantalla mostraría el mes equivocado (una
 * «carrera»). Aquí cada pedido nuevo cancela el anterior, y al cerrarse la pantalla se cancela el
 * que esté en curso.
 *
 * Uso, en una página:
 *
 *   protected readonly calendario = crearPedidoAlServidor<CalendarioMes>();
 *
 *   private pedirCalendarioAlServidor(): void {
 *     this.calendario.pedir(this.consultaApi.obtenerCalendarioDelMes(2026, 12));
 *   }
 *
 * y en la vista: `calendario.cargando()`, `calendario.respuesta()` y `calendario.error()`.
 */
export class PedidoAlServidor<T> {
  // 1. Datos que muestra la pantalla
  /** La última respuesta recibida. Mientras llega una nueva, sigue la anterior en pantalla. */
  readonly respuesta = signal<T | null>(null);
  readonly cargando = signal(false);
  /** El error del servidor, con su mensaje literal (D-08), o el aviso de una falla inesperada. */
  readonly error = signal<ErrorApi | null>(null);

  private pedidoEnCurso: Subscription | null = null;

  constructor(alCerrarLaPantalla?: DestroyRef) {
    alCerrarLaPantalla?.onDestroy(() => this.cancelar());
  }

  /**
   * Envía el pedido y cancela el anterior si todavía no respondió. `alRecibir` es opcional: lo que
   * la pantalla hace con la respuesta además de mostrarla (por ejemplo, elegir el primer día).
   */
  pedir(pedidoAlServidor: Observable<T>, alRecibir?: (respuesta: T) => void): void {
    this.cancelar();
    this.cargando.set(true);
    this.error.set(null);
    this.pedidoEnCurso = pedidoAlServidor.subscribe({
      next: (respuesta) => {
        this.respuesta.set(respuesta);
        this.cargando.set(false);
        if (alRecibir) {
          alRecibir(respuesta);
        }
      },
      error: (error: unknown) => {
        this.error.set(comoErrorApi(error));
        this.cargando.set(false);
      },
      complete: () => this.cargando.set(false),
    });
  }

  /** Cancela el pedido en curso, si hay uno. Su respuesta, si llega, ya no se muestra. */
  cancelar(): void {
    if (this.pedidoEnCurso === null) {
      return;
    }
    this.pedidoEnCurso.unsubscribe();
    this.pedidoEnCurso = null;
    this.cargando.set(false);
  }
}

/**
 * Crea el pedido de una pantalla y lo cancela solo cuando la pantalla se cierra. Se llama en el
 * inicializador de un campo de la página, donde Angular permite `inject`.
 */
export function crearPedidoAlServidor<T>(): PedidoAlServidor<T> {
  return new PedidoAlServidor<T>(inject(DestroyRef));
}
