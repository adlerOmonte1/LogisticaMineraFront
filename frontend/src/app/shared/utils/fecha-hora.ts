// Fechas y horas de la planta. Todas las pantallas las toman de aquí: así, si algún día cambia la
// zona horaria, se corrige en un solo lugar (D-F17).

/** La planta está en Huánuco: hora de Lima. */
export const ZONA_HORARIA_DE_LA_PLANTA = 'America/Lima';

/** Lima no tiene horario de verano: su desfase con UTC es siempre −05:00. */
export const DESFASE_DE_LA_PLANTA = '-05:00';

/** Un mes de un año. Ejemplo: `{ anio: 2026, mes: 12 }` es diciembre de 2026 (1 = enero). */
export interface MesDelAnio {
  anio: number;
  mes: number;
}

export interface FechaYHora {
  /** `AAAA-MM-DD`. */
  fecha: string;
  /** `HH:MM`. */
  hora: string;
}

/**
 * Nombres de los meses tal como se muestran en pantalla. Los usan el calendario y el selector
 * de periodo de la consolidación. La posición 0 es enero y la 11 es diciembre.
 * `readonly`: ninguna pantalla puede cambiar la lista por error.
 */
export const NOMBRES_DE_LOS_MESES: readonly string[] = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Encabezados cortos de las columnas de una semana. La semana empieza en lunes. */
export const NOMBRES_CORTOS_DE_LOS_DIAS: readonly string[] = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
];

// Separa una fecha-hora en sus partes con la hora de Lima. 'en-CA' da los números con ceros
// delante (año 2026, mes 03), que es lo que necesita el formato `AAAA-MM-DD`.
const PARTES_EN_LA_PLANTA = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA_DE_LA_PLANTA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Convierte el valor de un `<input type="datetime-local">` en la fecha-hora ISO en la zona de la
 * planta que espera el servidor. Vacío → `null`: el servidor usa «ahora».
 *
 * Ejemplo: '2026-11-03T10:30' → '2026-11-03T10:30:00-05:00'.
 */
export function aIsoLima(valorLocal: string | null | undefined): string | null {
  const texto = (valorLocal ?? '').trim();
  if (texto === '') {
    return null;
  }
  let conSegundos = texto;
  if (texto.length === 16) {
    conSegundos = `${texto}:00`; // '2026-11-03T10:30' → '2026-11-03T10:30:00'
  }
  return `${conSegundos}${DESFASE_DE_LA_PLANTA}`;
}

/**
 * Separa una fecha-hora ISO en la fecha y la hora que muestran los campos de un formulario, en la
 * zona de la planta y no en la del teléfono (D-F17).
 *
 * Ejemplo: '2026-12-12T15:30:00Z' → { fecha: '2026-12-12', hora: '10:30' }.
 */
export function separarFechaYHoraLima(iso: string): FechaYHora {
  // formatToParts devuelve una lista como [{type: 'year', value: '2026'}, {type: 'month', value: '12'}, …].
  // Se pasa a un diccionario: partes['year'] → '2026', partes['month'] → '12'.
  const partes: Record<string, string> = {};
  for (const parte of PARTES_EN_LA_PLANTA.formatToParts(new Date(iso))) {
    partes[parte.type] = parte.value;
  }
  return {
    fecha: `${partes['year']}-${partes['month']}-${partes['day']}`,
    hora: `${partes['hour']}:${partes['minute']}`,
  };
}

/**
 * La fecha y la hora de ahora en la planta, a partir de la hora actual en milisegundos (la que da
 * `RELOJ`). Se pide la hora como dato, y no se lee el reloj aquí, para que las pruebas puedan fijarla.
 *
 * Ejemplo: 04:30 del 13 de diciembre en UTC → { fecha: '2026-12-12', hora: '23:30' }.
 */
export function obtenerFechaYHoraDeAhoraEnLima(ahoraEnMilisegundos: number): FechaYHora {
  const ahoraEnIso = new Date(ahoraEnMilisegundos).toISOString(); // '2026-12-13T04:30:00.000Z'
  return separarFechaYHoraLima(ahoraEnIso);
}

/** La fecha de hoy en la planta. Ejemplo: a las 23:30 de Lima del 12 de diciembre → '2026-12-12'. */
export function obtenerFechaDeHoyEnLima(ahoraEnMilisegundos: number): string {
  return obtenerFechaYHoraDeAhoraEnLima(ahoraEnMilisegundos).fecha;
}

/**
 * El mes en curso en la planta. Ejemplo: el 1 de diciembre a las 22:00 de Lima (03:00 del 2 en
 * UTC) sigue siendo diciembre → { anio: 2026, mes: 12 }.
 */
export function obtenerMesEnCursoEnLima(ahoraEnMilisegundos: number): MesDelAnio {
  const fechaDeHoy = obtenerFechaDeHoyEnLima(ahoraEnMilisegundos); // '2026-12-01'
  const anio = Number(fechaDeHoy.slice(0, 4)); // 2026
  const mes = Number(fechaDeHoy.slice(5, 7)); // 12
  return { anio, mes };
}

/** El mes anterior. Ejemplos: marzo de 2026 → febrero de 2026; enero de 2026 → diciembre de 2025. */
export function calcularMesAnterior(mesDelAnio: MesDelAnio): MesDelAnio {
  if (mesDelAnio.mes === 1) {
    return { anio: mesDelAnio.anio - 1, mes: 12 }; // antes de enero viene diciembre del año anterior
  }
  return { anio: mesDelAnio.anio, mes: mesDelAnio.mes - 1 };
}

/** El mes siguiente. Ejemplos: marzo de 2026 → abril de 2026; diciembre de 2026 → enero de 2027. */
export function calcularMesSiguiente(mesDelAnio: MesDelAnio): MesDelAnio {
  if (mesDelAnio.mes === 12) {
    return { anio: mesDelAnio.anio + 1, mes: 1 }; // después de diciembre viene enero del año siguiente
  }
  return { anio: mesDelAnio.anio, mes: mesDelAnio.mes + 1 };
}

/**
 * Compara dos meses: negativo si el primero va antes, 0 si son el mismo y positivo si va después.
 * Ejemplos: (noviembre 2026, enero 2027) → negativo; (diciembre 2026, noviembre 2026) → positivo.
 */
export function compararMeses(primero: MesDelAnio, segundo: MesDelAnio): number {
  if (primero.anio !== segundo.anio) {
    return primero.anio - segundo.anio; // 2026 - 2027 = -1
  }
  return primero.mes - segundo.mes; // 12 - 11 = 1
}

/** Nombre del mes a partir de su número. Ejemplos: 1 → 'Enero'; 12 → 'Diciembre'. */
export function obtenerNombreDelMes(mes: number): string {
  const posicionEnLaLista = mes - 1; // la lista empieza en 0: enero está en la posición 0
  return NOMBRES_DE_LOS_MESES[posicionEnLaLista];
}
