import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';

import { Credenciales, UsuarioSesion } from '@models/usuario.model';
import { SesionApiService } from './sesion-api.service';
import { SesionService } from './sesion.service';

export const RUTA_INICIO_SESION = '/login';
export const RUTA_CAMBIO_CLAVE = '/cuenta/clave';
export const RUTA_PRINCIPAL = '/inicio';

/**
 * A dónde va el usuario recién autenticado: a cambiar la contraseña temporal si la tiene
 * (HU-M01-01 CA09); si no, al inicio (CA01).
 * Ejemplo: `true` → '/cuenta/clave'; `false` → '/inicio'.
 */
export function elegirRutaDeEntrada(debeCambiarClave: boolean): string {
  if (debeCambiarClave) {
    return RUTA_CAMBIO_CLAVE;
  }
  return RUTA_PRINCIPAL;
}

/**
 * Fachada del ciclo de vida de la sesión: iniciar, cerrar y expirar. Une la API y el estado,
 * y guarda el motivo del último cierre para que la pantalla de inicio de sesión lo muestre.
 */
@Injectable({ providedIn: 'root' })
export class AutenticacionService {
  private readonly sesionApi = inject(SesionApiService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly motivoDelUltimoCierre = signal<string | null>(null);

  /** Mensaje literal del servidor que explica por qué terminó la sesión anterior. */
  readonly motivoCierre = this.motivoDelUltimoCierre.asReadonly();

  iniciarSesion(credenciales: Credenciales): Observable<UsuarioSesion> {
    return this.sesionApi.obtenerSesionConCredenciales(credenciales).pipe(
      tap((respuesta) => {
        this.motivoDelUltimoCierre.set(null);
        this.sesion.guardarSesionIniciada(respuesta);
      }),
      map((respuesta) => respuesta.usuario),
    );
  }

  /** Ruta a la que va el usuario recién autenticado (HU-M01-01 CA01 y CA09). */
  elegirRutaDeEntradaDelUsuario(usuario: UsuarioSesion): string {
    return elegirRutaDeEntrada(usuario.debe_cambiar_clave);
  }

  /**
   * Cierre pedido por el usuario (HU-M01-01 CA05): primero se pide al servidor que anule el
   * `refresh`. Si el servidor falla, la sesión se cierra igual en el navegador.
   */
  cerrarSesion(motivo: string | null = null): Observable<void> {
    return this.anularTokenDeRenovacionSiHayUno().pipe(
      finalize(() => this.terminarSesionYVolverAlInicioDeSesion(motivo)),
    );
  }

  /** El servidor dio la sesión por terminada (401): no hay token que invalidar. */
  expirarSesion(motivo: string): void {
    this.terminarSesionYVolverAlInicioDeSesion(motivo);
  }

  descartarMotivoDeCierre(): void {
    this.motivoDelUltimoCierre.set(null);
  }

  private anularTokenDeRenovacionSiHayUno(): Observable<void> {
    const refresh = this.sesion.refresh;
    if (refresh === null) {
      return of(undefined);
    }
    // Un error del servidor no detiene el cierre: se convierte en «terminó» con `of(undefined)`.
    return this.sesionApi.anularTokenDeRenovacion(refresh).pipe(catchError(() => of(undefined)));
  }

  private terminarSesionYVolverAlInicioDeSesion(motivo: string | null): void {
    this.sesion.olvidarSesion();
    this.motivoDelUltimoCierre.set(motivo);
    void this.router.navigateByUrl(RUTA_INICIO_SESION);
  }
}
