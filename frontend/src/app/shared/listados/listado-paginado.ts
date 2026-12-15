import { DestroyRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

import { ErrorApi, esErrorApi } from '@models/error-api.model';
import { Pagina } from '@models/pagina.model';

/** Cómo pide la página al servidor el listado. Ejemplo: (filtro, 2) → la segunda página con ese filtro. */
export type PedidoDePagina<T, F> = (filtro: F, pagina: number) => Observable<Pagina<T>>;

/**
 * Estado de un listado paginado del servidor: filtro, página, filas, carga y error. Una
 * consulta nueva cancela la anterior, así que una respuesta lenta nunca pisa a una reciente.
 *
 * Se crea con `crearListadoPaginado()` en el inicializador de un campo de la página.
 */
export class ListadoPaginado<T, F extends object> {
  readonly filtro: WritableSignal<F>;
  readonly pagina = signal(1);
  readonly paginaRecibida = signal<Pagina<T> | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<ErrorApi | null>(null);

  readonly filas = computed(() => this.paginaRecibida()?.results ?? []);
  readonly total = computed(() => this.paginaRecibida()?.count ?? 0);
  readonly vacio = computed(() => this.paginaRecibida() !== null && this.total() === 0);

  private pedidoEnCurso: Subscription | null = null;

  constructor(
    private readonly pedirPagina: PedidoDePagina<T, F>,
    filtroInicial: F,
    destroyRef?: DestroyRef,
  ) {
    this.filtro = signal<F>(filtroInicial);
    destroyRef?.onDestroy(() => this.pedidoEnCurso?.unsubscribe());
  }

  /** Pide al servidor la página actual con el filtro actual, y cancela el pedido anterior. */
  pedirPaginaAlServidor(): void {
    this.pedidoEnCurso?.unsubscribe();
    this.cargando.set(true);
    this.error.set(null);
    this.pedidoEnCurso = this.pedirPagina(this.filtro(), this.pagina()).subscribe({
      next: (pagina) => {
        this.paginaRecibida.set(pagina);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.error.set(esErrorApi(error) ? error : null);
        this.cargando.set(false);
      },
    });
  }

  filtrar(cambios: Partial<F>): void {
    this.filtro.update((actual) => ({ ...actual, ...cambios }));
    this.pagina.set(1);
    this.pedirPaginaAlServidor();
  }

  irAPagina(numero: number): void {
    this.pagina.set(numero);
    this.pedirPaginaAlServidor();
  }
}

export function crearListadoPaginado<T, F extends object>(
  pedirPagina: PedidoDePagina<T, F>,
  filtroInicial: F,
): ListadoPaginado<T, F> {
  return new ListadoPaginado(pedirPagina, filtroInicial, inject(DestroyRef));
}
