import { Route } from '@angular/router';

import { Permiso } from '../autorizacion/permisos';
import { permisoGuard } from '../guards/sesion.guards';
import type { ContenidoDePantallaPendiente } from './paginas/pantalla-pendiente.page';

/** Una pantalla que todavía no existe: su ruta, su título, la fase que la construye y su permiso. */
interface PantallaPendiente {
  ruta: string;
  titulo: string;
  fase: string;
  permiso: Permiso;
}

/**
 * Rutas de fases posteriores (docs/plan-implementacion.md §4). Cada una se reemplaza por su
 * feature al construir la fase; mientras tanto, el menú de cada rol está completo.
 */
// Desde FB7 todas las pantallas del menú existen; el mecanismo queda para una pantalla nueva.
const PANTALLAS_PENDIENTES: readonly PantallaPendiente[] = [];

/**
 * La ruta de una pantalla pendiente: con su permiso y la página que avisa en qué fase se construye.
 * Ejemplo: ('reportes', 'Reportes', 'FB8', 'CONSULTAR') → `/reportes` muestra
 * «Esta pantalla se construye en la fase FB8».
 */
export function crearRutaPendiente(pantalla: PantallaPendiente): Route {
  const contenido: ContenidoDePantallaPendiente = { titulo: pantalla.titulo, fase: pantalla.fase };
  return {
    path: pantalla.ruta,
    title: pantalla.titulo,
    canActivate: [permisoGuard(pantalla.permiso)],
    // eslint-disable-next-line id-denylist -- Angular pide este nombre: así pasa el contenido a la página
    data: contenido,
    loadComponent: () =>
      import('./paginas/pantalla-pendiente.page').then((modulo) => modulo.PantallaPendientePage),
  };
}

export const RUTAS_PENDIENTES: Route[] = PANTALLAS_PENDIENTES.map((pantalla) => crearRutaPendiente(pantalla));
