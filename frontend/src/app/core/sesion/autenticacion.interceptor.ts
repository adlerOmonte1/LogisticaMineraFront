import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs';

import { API_URL } from '../http/api-url.token';
import { PETICION_SIN_SESION } from '../http/contexto-http';
import { RenovacionSesionService } from './renovacion-sesion.service';
import { SesionService } from './sesion.service';

/**
 * Adjunta `Authorization: Bearer` solo a la API propia —nunca a un tercero— y, antes de
 * enviar, renueva el `access` si corresponde (D-F20).
 */
export const autenticacionInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const esDeLaApi = peticion.url.startsWith(inject(API_URL));
  if (!esDeLaApi) {
    return siguiente(peticion);
  }
  if (peticion.context.get(PETICION_SIN_SESION)) {
    return siguiente(peticion); // inicio y cierre de sesión: no llevan token
  }
  const sesion = inject(SesionService);
  // `switchMap` espera a que termine la renovación (si hizo falta) y recién entonces envía la
  // petición, con el `access` que haya en ese momento.
  return inject(RenovacionSesionService)
    .renovarSiCorresponde()
    .pipe(
      switchMap(() => {
        const access = sesion.access;
        if (access === null) {
          return siguiente(peticion);
        }
        return siguiente(peticion.clone({ setHeaders: { Authorization: `Bearer ${access}` } }));
      }),
    );
};
