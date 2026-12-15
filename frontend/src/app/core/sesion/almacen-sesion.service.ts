import { Injectable } from '@angular/core';

import { UsuarioSesion } from '@models/usuario.model';

/** Lo que se guarda en el navegador para no perder la sesión al recargar la página. */
export interface SesionGuardada {
  access: string;
  refresh: string;
  usuario: UsuarioSesion;
}

/** El nombre con que se guarda en `localStorage`. No se cambia: se perderían las sesiones abiertas. */
const CLAVE_DE_LA_SESION_EN_EL_NAVEGADOR = 'consmin.sesion';

/**
 * Persistencia de la sesión en `localStorage` (D-F02, revisada en D-F20). Si el navegador no
 * permite almacenar —modo privado, cuota—, la sesión sigue en memoria y se pierde al recargar.
 */
@Injectable({ providedIn: 'root' })
export class AlmacenSesionService {
  leerSesionGuardada(): SesionGuardada | null {
    try {
      const textoGuardado = localStorage.getItem(CLAVE_DE_LA_SESION_EN_EL_NAVEGADOR);
      if (textoGuardado === null || textoGuardado === '') {
        return null;
      }
      return JSON.parse(textoGuardado) as SesionGuardada;
    } catch {
      return null; // un texto que no es JSON, o un navegador sin almacenamiento
    }
  }

  guardarSesion(sesion: SesionGuardada): void {
    try {
      localStorage.setItem(CLAVE_DE_LA_SESION_EN_EL_NAVEGADOR, JSON.stringify(sesion));
    } catch {
      // Sin almacenamiento disponible: la sesión vive solo en memoria.
    }
  }

  borrarSesionGuardada(): void {
    try {
      localStorage.removeItem(CLAVE_DE_LA_SESION_EN_EL_NAVEGADOR);
    } catch {
      // Nada que borrar.
    }
  }
}
