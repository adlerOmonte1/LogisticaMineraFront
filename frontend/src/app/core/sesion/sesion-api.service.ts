import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';

import { Credenciales, RespuestaLogin, RespuestaRenovacion } from '@models/usuario.model';
import { API_URL } from '../http/api-url.token';
import { contextoSinSesion } from '../http/contexto-http';
import { TIEMPO_MAXIMO_DE_ESPERA_MS } from '../http/tiempo-de-espera.interceptor';

/**
 * Endpoints de sesión de M01 (docs/contrato-api.md §2.1). Es el `data-access` del núcleo.
 *
 * La renovación usa `HttpBackend` directamente: si pasara por los interceptores, el de
 * autenticación intentaría renovar la propia renovación.
 */
@Injectable({ providedIn: 'root' })
export class SesionApiService {
  private readonly http = inject(HttpClient);
  private readonly httpSinInterceptores = new HttpClient(inject(HttpBackend));
  /** '/api/v1/auth' */
  private readonly direccionDeAuth = `${inject(API_URL)}/auth`;

  /** Usuario y contraseña → los dos tokens y el usuario de la sesión (HU-M01-01). */
  obtenerSesionConCredenciales(credenciales: Credenciales): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(`${this.direccionDeAuth}/login/`, credenciales, {
      context: contextoSinSesion(),
    });
  }

  /** Cierre de sesión: el servidor deja sin efecto el `refresh`, que ya no sirve para renovar. */
  anularTokenDeRenovacion(refresh: string): Observable<void> {
    return this.http
      .post<null>(`${this.direccionDeAuth}/logout/`, { refresh }, { context: contextoSinSesion() })
      .pipe(map(() => undefined));
  }

  /**
   * Con el `refresh` pide un `access` nuevo y devuelve solo ese texto. Como no pasa por los
   * interceptores, el tiempo máximo de espera se pone aquí: si se agota, la renovación falla y la
   * petición sigue con el `access` que había.
   */
  obtenerAccessRenovado(refresh: string): Observable<string> {
    return this.httpSinInterceptores
      .post<RespuestaRenovacion>(`${this.direccionDeAuth}/refresh/`, { refresh })
      .pipe(
        timeout(TIEMPO_MAXIMO_DE_ESPERA_MS),
        map((respuesta) => respuesta.access),
      );
  }
}
