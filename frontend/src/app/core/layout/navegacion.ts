import { Permiso } from '../autorizacion/permisos';

export type SeccionNavegacion = 'General' | 'Gestión';

/** Una entrada del menú: a dónde lleva, con qué ícono y qué permiso la habilita. */
export interface EntradaNavegacion {
  etiqueta: string;
  ruta: string;
  icono: string;
  permiso: Permiso;
  seccion: SeccionNavegacion;
  /** Activa solo con la ruta exacta (`/consulta` no debe marcarse en `/consulta/ingresos`). */
  exacta?: boolean;
}

/** Las entradas de una sección del menú, en su orden. */
export interface GrupoNavegacion {
  seccion: SeccionNavegacion;
  entradas: readonly EntradaNavegacion[];
}

/** Cómo decide `routerLinkActive` si un enlace está activo (la forma la pide Angular). */
export interface ComoSeMarcaActiva {
  exact: boolean;
}

/**
 * Menú del sistema: mismo orden y textos que el `NAV` de la maqueta, con las rutas del
 * cliente (docs/pantallas.md §2). Cada entrada lleva el permiso que la habilita; el menú de
 * cada rol se deduce de la matriz, no se escribe aparte (HU-M01-03 CA01).
 */
export const NAVEGACION: readonly EntradaNavegacion[] = [
  { etiqueta: 'Inicio', ruta: '/inicio', icono: 'home', permiso: 'CONSULTAR', seccion: 'General' },
  {
    etiqueta: 'Ingresos',
    ruta: '/consulta/ingresos',
    icono: 'inbox',
    permiso: 'CONSULTAR',
    seccion: 'General',
  },
  {
    etiqueta: 'Destares',
    ruta: '/ingresos/destares',
    icono: 'scale',
    permiso: 'REGISTRAR_DESTARE',
    seccion: 'General',
  },
  {
    etiqueta: 'Calendario',
    ruta: '/consulta/calendario',
    icono: 'calendar_month',
    permiso: 'CONSULTAR',
    seccion: 'General',
  },
  {
    etiqueta: 'Trazabilidad',
    ruta: '/lotes',
    icono: 'account_tree',
    permiso: 'CONSULTAR',
    seccion: 'General',
  },
  {
    etiqueta: 'Cierre de lotes',
    ruta: '/lotes/cierre',
    icono: 'task_alt',
    permiso: 'CERRAR_LOTE',
    seccion: 'General',
  },
  {
    etiqueta: 'Consulta',
    ruta: '/consulta',
    icono: 'search',
    permiso: 'CONSULTAR',
    seccion: 'General',
    exacta: true,
  },
  {
    etiqueta: 'Consolidación',
    ruta: '/consolidacion',
    icono: 'bar_chart',
    permiso: 'CONSOLIDAR',
    seccion: 'General',
  },
  {
    etiqueta: 'Catálogos',
    ruta: '/catalogos',
    icono: 'description',
    permiso: 'GESTIONAR_CATALOGO',
    seccion: 'Gestión',
  },
  {
    etiqueta: 'Administración',
    ruta: '/administracion',
    icono: 'admin_panel_settings',
    permiso: 'GESTIONAR_USUARIOS',
    seccion: 'Gestión',
  },
];

/** Botón principal del armazón: registrar es la operación más frecuente en planta. */
export const ACCION_PRINCIPAL: EntradaNavegacion = {
  etiqueta: 'Registrar ingreso',
  ruta: '/ingresos/registrar',
  icono: 'add_a_photo',
  permiso: 'REGISTRAR_INGRESO',
  seccion: 'General',
};

/** Barra inferior del teléfono, con el registro al centro (docs/pantallas.md §3). */
export const RUTAS_DE_LA_BARRA_INFERIOR: readonly string[] = [
  '/inicio',
  '/consulta/ingresos',
  '/ingresos/registrar',
  '/lotes',
  '/consulta',
];

// Son constantes para que `routerLinkActive` reciba siempre el mismo objeto y no vuelva a revisar
// la ruta en cada pasada de la pantalla.
const SOLO_LA_RUTA_EXACTA: ComoSeMarcaActiva = { exact: true };
const LA_RUTA_Y_SUS_HIJAS: ComoSeMarcaActiva = { exact: false };

/**
 * Las entradas que el rol puede usar, en el orden del menú.
 * Ejemplo: para el Supervisor quedan Inicio, Ingresos, Destares, Calendario, Trazabilidad y Consulta.
 */
export function filtrarEntradasPermitidas(
  entradas: readonly EntradaNavegacion[],
  puede: (permiso: Permiso) => boolean,
): EntradaNavegacion[] {
  return entradas.filter((entrada) => puede(entrada.permiso));
}

/**
 * La acción principal, si el rol puede registrar; si no, `null` y el botón no se muestra.
 * Hoy los tres roles registran (RN-M01-09), así que siempre aparece.
 */
export function obtenerAccionPrincipalPermitida(
  puede: (permiso: Permiso) => boolean,
): EntradaNavegacion | null {
  if (puede(ACCION_PRINCIPAL.permiso)) {
    return ACCION_PRINCIPAL;
  }
  return null;
}

/**
 * Agrupa las entradas por sección, sin cambiar su orden.
 * Ejemplo: [Inicio (General), Ingresos (General), Catálogos (Gestión)]
 *   → [{ General: [Inicio, Ingresos] }, { Gestión: [Catálogos] }]
 */
export function agruparPorSeccion(entradas: readonly EntradaNavegacion[]): GrupoNavegacion[] {
  const grupos: { seccion: SeccionNavegacion; entradas: EntradaNavegacion[] }[] = [];
  for (const entrada of entradas) {
    const grupoDeSuSeccion = grupos.find((grupo) => grupo.seccion === entrada.seccion);
    if (grupoDeSuSeccion === undefined) {
      grupos.push({ seccion: entrada.seccion, entradas: [entrada] }); // primera de su sección
    } else {
      grupoDeSuSeccion.entradas.push(entrada);
    }
  }
  return grupos;
}

/**
 * Las entradas de la barra inferior del teléfono, en el orden de `RUTAS_DE_LA_BARRA_INFERIOR`.
 * Una ruta que el rol no puede usar no aparece.
 * Ejemplo: con todo permitido → Inicio, Ingresos, Registrar ingreso, Trazabilidad, Consulta.
 */
export function elegirEntradasDeLaBarraInferior(
  entradasPermitidas: readonly EntradaNavegacion[],
): EntradaNavegacion[] {
  const candidatas = [...entradasPermitidas, ACCION_PRINCIPAL];
  const elegidas: EntradaNavegacion[] = [];
  for (const ruta of RUTAS_DE_LA_BARRA_INFERIOR) {
    const entradaDeLaRuta = candidatas.find((entrada) => entrada.ruta === ruta);
    if (entradaDeLaRuta !== undefined) {
      elegidas.push(entradaDeLaRuta);
    }
  }
  return elegidas;
}

/**
 * Si el enlace se marca activo solo en su ruta o también en sus rutas hijas.
 * Ejemplo: «Consulta» (`/consulta`) no se marca en `/consulta/ingresos`; «Trazabilidad» (`/lotes`)
 * sí se marca en `/lotes/12`.
 */
export function elegirComoSeMarcaActiva(entrada: EntradaNavegacion): ComoSeMarcaActiva {
  if (entrada.exacta === true) {
    return SOLO_LA_RUTA_EXACTA;
  }
  return LA_RUTA_Y_SUS_HIJAS;
}
