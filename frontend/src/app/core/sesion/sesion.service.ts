import { Injectable, computed, inject, signal } from '@angular/core';

import { Rol } from '@models/rol.model';
import { RespuestaLogin, UsuarioSesion } from '@models/usuario.model';
import { AlmacenSesionService, SesionGuardada } from './almacen-sesion.service';
import { leerVencimientoEnMs } from './token-jwt';

/**
 * Estado de la sesión: quién es el usuario y con qué tokens habla con la API. No hace
 * peticiones ni navega (responsabilidad única): eso es de `AutenticacionService`.
 */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly almacen = inject(AlmacenSesionService);
  /** Al abrir la aplicación se recupera la sesión que quedó guardada en el navegador, si hay una. */
  private readonly sesionActual = signal<SesionGuardada | null>(this.almacen.leerSesionGuardada());

  // 1. Datos de la sesión
  readonly usuario = computed<UsuarioSesion | null>(() => this.sesionActual()?.usuario ?? null);
  readonly autenticado = computed(() => this.sesionActual() !== null);
  readonly rol = computed<Rol | null>(() => this.usuario()?.rol ?? null);
  readonly debeCambiarClave = computed(() => this.usuario()?.debe_cambiar_clave ?? false);

  get access(): string | null {
    return this.sesionActual()?.access ?? null;
  }

  get refresh(): string | null {
    return this.sesionActual()?.refresh ?? null;
  }

  /** Vencimiento del `access` en milisegundos; `null` sin sesión o con un token ilegible. */
  get vencimientoDelAccessEnMs(): number | null {
    const access = this.access;
    if (access === null) {
      return null;
    }
    return leerVencimientoEnMs(access);
  }

  // 4. Cambios de la sesión
  guardarSesionIniciada({ access, refresh, usuario }: RespuestaLogin): void {
    this.guardarEnMemoriaYEnElNavegador({ access, refresh, usuario });
  }

  /** Tras una renovación: el `access` nuevo reemplaza al anterior; el resto queda igual. */
  reemplazarAccess(access: string): void {
    const sesion = this.sesionActual();
    if (sesion !== null) {
      this.guardarEnMemoriaYEnElNavegador({ ...sesion, access });
    }
  }

  /** El servidor exige cambiar la contraseña temporal (HU-M01-01 CA09). */
  marcarClaveTemporalPendiente(): void {
    this.modificarUsuarioDeLaSesion({ debe_cambiar_clave: true });
  }

  olvidarSesion(): void {
    this.sesionActual.set(null);
    this.almacen.borrarSesionGuardada();
  }

  private modificarUsuarioDeLaSesion(cambios: Partial<UsuarioSesion>): void {
    const sesion = this.sesionActual();
    if (sesion !== null) {
      this.guardarEnMemoriaYEnElNavegador({ ...sesion, usuario: { ...sesion.usuario, ...cambios } });
    }
  }

  private guardarEnMemoriaYEnElNavegador(sesion: SesionGuardada): void {
    this.sesionActual.set(sesion);
    this.almacen.guardarSesion(sesion);
  }
}
