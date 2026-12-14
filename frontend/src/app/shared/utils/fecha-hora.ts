/** Lima no tiene horario de verano: su desfase con UTC es siempre −05:00. */
const DESFASE_LIMA = '-05:00';

/**
 * Convierte el valor de un `<input type="datetime-local">` (`2026-11-03T10:30`) en la fecha-hora
 * ISO en la zona de la planta que espera el servidor. Vacío → `null`: el servidor usa «ahora».
 */
export function aIsoLima(valorLocal: string | null | undefined): string | null {
  const texto = (valorLocal ?? '').trim();
  if (!texto) {
    return null;
  }
  const conSegundos = texto.length === 16 ? `${texto}:00` : texto;
  return `${conSegundos}${DESFASE_LIMA}`;
}

const PARTES_LIMA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface FechaYHora {
  /** `AAAA-MM-DD`. */
  fecha: string;
  /** `HH:MM`. */
  hora: string;
}

/**
 * Separa una fecha-hora ISO en la fecha y la hora que muestran los campos de un formulario, en
 * la zona de la planta y no en la del teléfono (D-F17).
 */
export function separarFechaYHoraLima(iso: string): FechaYHora {
  // formatToParts devuelve una lista como [{type: 'year', value: '2026'}, {type: 'month', value: '12'}, …].
  // Se pasa a un diccionario: partes['year'] → '2026', partes['month'] → '12'.
  const partes: Record<string, string> = {};
  for (const parte of PARTES_LIMA.formatToParts(new Date(iso))) {
    partes[parte.type] = parte.value;
  }
  return {
    fecha: `${partes['year']}-${partes['month']}-${partes['day']}`,
    hora: `${partes['hour']}:${partes['minute']}`,
  };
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

/** Nombre del mes a partir de su número. Ejemplos: 1 → 'Enero'; 12 → 'Diciembre'. */
export function obtenerNombreDelMes(mes: number): string {
  const posicionEnLaLista = mes - 1; // la lista empieza en 0: enero está en la posición 0
  return NOMBRES_DE_LOS_MESES[posicionEnLaLista];
}
