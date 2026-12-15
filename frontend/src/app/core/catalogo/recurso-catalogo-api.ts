import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';

import { API_URL } from '../http/api-url.token';
import { pedirTodasLasPaginas } from '../http/paginacion';
import { crearParametros } from '../http/parametros-http';
import { ConMensaje, Pagina } from '@models/pagina.model';

/** Filtro común de los tres catálogos: por defecto el backend lista solo los vigentes. */
export interface FiltroCatalogo {
  incluir_inactivos?: boolean;
}

/** Lo mínimo que tiene todo registro de catálogo. */
export interface RegistroCatalogo {
  id: number;
  activo: boolean;
}

/** Baja lógica y reactivación (D-07, D-22). Lo único que necesita la página base. */
export interface EstadoCatalogoApi<T> {
  desactivarPorId(id: number): Observable<ConMensaje<T>>;
  reactivarPorId(id: number): Observable<ConMensaje<T>>;
}

/**
 * API de un catálogo de M02. Las tres entidades comparten forma en el backend
 * (`CatalogoViewSet`): listar, crear, ver, editar, desactivar y reactivar; aquí se escribe una
 * vez y cada servicio solo añade lo propio (abierto a extensión, cerrado a modificación).
 *
 * Los tipos son: `TRecurso`, el registro (un vehículo); `TAlta`, lo que se envía para crearlo;
 * `TCambios`, lo que se envía para editarlo; `TFiltro`, los filtros propios de su listado.
 *
 * `listarTodosLosVigentes()` guarda en memoria la lista completa para los selectores (D-F16) y
 * la olvida con cada escritura propia, para que el próximo selector vea el cambio.
 */
export abstract class RecursoCatalogoApi<
  TRecurso extends RegistroCatalogo,
  TAlta,
  TCambios,
  TFiltro extends object = object,
> implements EstadoCatalogoApi<TRecurso>
{
  protected readonly http = inject(HttpClient);
  /** '/api/v1/catalogo/vehiculos/' */
  protected readonly direccionDelCatalogo: string;
  private vigentesGuardados: Observable<TRecurso[]> | null = null;

  /** `recurso` es el tramo de la dirección: 'vehiculos', 'transportistas' o 'tipos-mineral'. */
  protected constructor(recurso: string) {
    this.direccionDelCatalogo = `${inject(API_URL)}/catalogo/${recurso}/`;
  }

  /** Una página del listado, con sus filtros: `{ incluir_inactivos: true }`, página 2 → `?incluir_inactivos=1&page=2`. */
  listarPorPagina(filtro: TFiltro & FiltroCatalogo, pagina = 1): Observable<Pagina<TRecurso>> {
    return this.http.get<Pagina<TRecurso>>(this.direccionDelCatalogo, {
      params: crearParametros({ ...filtro, page: pagina }),
    });
  }

  /**
   * Todos los vigentes, de todas las páginas, para un selector. La primera vez los pide; las
   * siguientes devuelve lo guardado, sin otro pedido. `shareReplay(1)` guarda la última respuesta
   * y se la da a cada selector que la pida. Si el pedido falla, no se guarda nada.
   */
  listarTodosLosVigentes(): Observable<TRecurso[]> {
    if (this.vigentesGuardados === null) {
      this.vigentesGuardados = pedirTodasLasPaginas<TRecurso>(this.http, this.direccionDelCatalogo).pipe(
        catchError((error: unknown) => {
          this.olvidarVigentesGuardados();
          return throwError(() => error);
        }),
        shareReplay(1),
      );
    }
    return this.vigentesGuardados;
  }

  obtenerPorId(id: number): Observable<TRecurso> {
    return this.http.get<TRecurso>(this.escribirDireccionDelRegistro(id));
  }

  registrarNuevo(alta: TAlta): Observable<TRecurso> {
    return this.http
      .post<TRecurso>(this.direccionDelCatalogo, alta)
      .pipe(tap(() => this.olvidarVigentesGuardados()));
  }

  actualizarPorId(id: number, cambios: TCambios): Observable<TRecurso> {
    return this.http
      .patch<TRecurso>(this.escribirDireccionDelRegistro(id), cambios)
      .pipe(tap(() => this.olvidarVigentesGuardados()));
  }

  desactivarPorId(id: number): Observable<ConMensaje<TRecurso>> {
    return this.http
      .patch<ConMensaje<TRecurso>>(this.escribirDireccionDelRegistro(id, 'desactivar'), {})
      .pipe(tap(() => this.olvidarVigentesGuardados()));
  }

  reactivarPorId(id: number): Observable<ConMensaje<TRecurso>> {
    return this.http
      .patch<ConMensaje<TRecurso>>(this.escribirDireccionDelRegistro(id, 'reactivar'), {})
      .pipe(tap(() => this.olvidarVigentesGuardados()));
  }

  /** Tras un cambio hecho fuera de este servicio, el próximo selector vuelve a pedir la lista. */
  olvidarVigentesGuardados(): void {
    this.vigentesGuardados = null;
  }

  /**
   * La dirección de un registro, con una acción opcional al final.
   * Ejemplos: (7) → '/api/v1/catalogo/vehiculos/7/'; (7, 'tara') → '/api/v1/catalogo/vehiculos/7/tara/'.
   */
  protected escribirDireccionDelRegistro(id: number, accion?: string): string {
    if (accion === undefined) {
      return `${this.direccionDelCatalogo}${id}/`;
    }
    return `${this.direccionDelCatalogo}${id}/${accion}/`;
  }
}
