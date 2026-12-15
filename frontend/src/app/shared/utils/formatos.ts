// Formatos para mostrar toneladas y fechas. Los pipes `toneladas` y `fechaLima` (para la vista) y
// cualquier TypeScript que arme un texto (por ejemplo, un resumen del lote) usan estas mismas
// funciones, así una cifra se ve igual en todas las pantallas.

import { DESFASE_DE_LA_PLANTA, ZONA_HORARIA_DE_LA_PLANTA } from './fecha-hora';

/** Lo que se muestra cuando falta el dato o no se puede leer. */
export const TEXTO_SIN_DATO = '—';

/** Cómo se muestra una fecha: solo el día, día y hora, o solo la hora. */
export type FormatoFecha = 'fecha' | 'fechaHora' | 'hora';

// Toneladas con dos decimales, como las escribe la balanza. Ejemplo: 32.4 → '32.40'.
const FORMATO_DE_TONELADAS = new Intl.NumberFormat('es-PE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Un formato por cada forma de mostrar una fecha, siempre con la hora de Lima (D-F17).
const FORMATOS_DE_FECHA: Readonly<Record<FormatoFecha, Intl.DateTimeFormat>> = {
  fecha: new Intl.DateTimeFormat('es-PE', {
    timeZone: ZONA_HORARIA_DE_LA_PLANTA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }),
  fechaHora: new Intl.DateTimeFormat('es-PE', {
    timeZone: ZONA_HORARIA_DE_LA_PLANTA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }),
  hora: new Intl.DateTimeFormat('es-PE', {
    timeZone: ZONA_HORARIA_DE_LA_PLANTA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }),
};

// Una fecha sola, sin hora: '2026-12-12'.
const ES_SOLO_UNA_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Toneladas para mostrar. Los decimales llegan del servidor como texto (`"32.40"`, D-F17) y solo se
 * convierten aquí, al presentarlos.
 *
 * Ejemplos: '32.4' → '32.40 t'; ('32.4', false) → '32.40'; null → '—'; 'abc' → '—'.
 */
export function escribirToneladas(valor: string | number | null | undefined, conUnidad = true): string {
  if (valor === null || valor === undefined || valor === '') {
    return TEXTO_SIN_DATO;
  }
  const numero = Number(valor); // '32.4' → 32.4
  if (Number.isNaN(numero)) {
    return TEXTO_SIN_DATO;
  }
  const cifra = FORMATO_DE_TONELADAS.format(numero); // '32.40'
  if (conUnidad) {
    return `${cifra} t`;
  }
  return cifra;
}

/**
 * Fecha para mostrar, con la hora de Lima y no con la del teléfono (D-F17).
 *
 * Ejemplos:
 *   ('2026-12-12T15:30:00Z') → '12/12/2026 10:30'
 *   ('2026-12-12T15:30:00Z', 'hora') → '10:30'
 *   ('2026-12-12', 'fecha') → '12/12/2026' (una fecha sola no se corre de día por la zona horaria)
 *   (null) → '—'
 */
export function escribirFechaEnLima(
  valor: string | null | undefined,
  formato: FormatoFecha = 'fechaHora',
): string {
  if (!valor) {
    return TEXTO_SIN_DATO;
  }
  let instante = valor;
  if (ES_SOLO_UNA_FECHA.test(valor)) {
    // Una fecha sola se lee al mediodía de Lima: ninguna zona horaria la pasa al día anterior.
    instante = `${valor}T12:00:00${DESFASE_DE_LA_PLANTA}`; // '2026-12-12T12:00:00-05:00'
  }
  const fecha = new Date(instante);
  if (Number.isNaN(fecha.getTime())) {
    return TEXTO_SIN_DATO;
  }
  const texto = FORMATOS_DE_FECHA[formato].format(fecha); // '12/12/2026, 10:30'
  return texto.replace(',', ''); // '12/12/2026 10:30'
}
