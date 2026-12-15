import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, toArray } from 'rxjs';

import { Pagina } from '@models/pagina.model';

/** Una página recibida, con su número para saber cuál pedir después. */
interface PaginaNumerada<T> {
  numero: number;
  pagina: Pagina<T>;
}

/**
 * Trae todas las páginas de un listado y devuelve sus filas juntas, en orden.
 * Ejemplo: página 1 → [A, B] (con `next`), página 2 → [C] (sin `next`) → [A, B, C].
 *
 * No sigue la URL absoluta de `next`: el backend la arma con su propio host y, detrás del
 * proxy de desarrollo, apunta a otro origen al que el interceptor no adjunta el token. Pide
 * `?page=n+1` sobre la misma ruta mientras `next` no sea nulo.
 */
export function pedirTodasLasPaginas<T>(
  http: HttpClient,
  url: string,
  parametros: HttpParams = new HttpParams(),
): Observable<T[]> {
  const pedirPagina = (numero: number): Observable<PaginaNumerada<T>> =>
    http
      .get<Pagina<T>>(url, { params: parametros.set('page', numero) })
      .pipe(map((pagina) => ({ numero, pagina })));

  // `expand` pide la siguiente cada vez que llega una página con `next`; `toArray` espera a que
  // lleguen todas y las entrega juntas.
  return pedirPagina(1).pipe(
    expand((recibida) => {
      if (!recibida.pagina.next) {
        return EMPTY; // era la última
      }
      return pedirPagina(recibida.numero + 1);
    }),
    toArray(),
    map((paginasRecibidas) => juntarLasFilas(paginasRecibidas)),
  );
}

function juntarLasFilas<T>(paginasRecibidas: readonly PaginaNumerada<T>[]): T[] {
  const filas: T[] = [];
  for (const recibida of paginasRecibidas) {
    filas.push(...recibida.pagina.results);
  }
  return filas;
}
