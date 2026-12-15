import {
  aIsoLima,
  calcularMesAnterior,
  calcularMesSiguiente,
  compararMeses,
  obtenerFechaDeHoyEnLima,
  obtenerMesEnCursoEnLima,
  separarFechaYHoraLima,
} from './fecha-hora';

// Instantes fijos, en milisegundos, como los daría RELOJ en una prueba.
const MEDIANOCHE_DE_LIMA_DEL_13_DE_DICIEMBRE = Date.parse('2026-12-13T05:00:00Z'); // 00:00 en Lima
const UN_MINUTO_ANTES_DE_LA_MEDIANOCHE_DE_LIMA = Date.parse('2026-12-13T04:59:00Z'); // 23:59 del 12
const NOCHE_DEL_ULTIMO_DIA_DE_NOVIEMBRE = Date.parse('2026-12-01T03:00:00Z'); // 22:00 del 30/11 en Lima
const ULTIMA_HORA_DEL_ANIO_EN_LIMA = Date.parse('2027-01-01T04:30:00Z'); // 23:30 del 31/12 en Lima

describe('Fechas y horas de la planta', () => {
  it('hoy es el día de Lima, no el de UTC: a las 23:59 de Lima sigue siendo el 12', () => {
    expect(obtenerFechaDeHoyEnLima(UN_MINUTO_ANTES_DE_LA_MEDIANOCHE_DE_LIMA)).toBe('2026-12-12');
  });

  it('a la medianoche de Lima ya es el día siguiente', () => {
    expect(obtenerFechaDeHoyEnLima(MEDIANOCHE_DE_LIMA_DEL_13_DE_DICIEMBRE)).toBe('2026-12-13');
  });

  it('el último día del mes, de noche en Lima, el mes en curso sigue siendo ese mes', () => {
    expect(obtenerMesEnCursoEnLima(NOCHE_DEL_ULTIMO_DIA_DE_NOVIEMBRE)).toEqual({ anio: 2026, mes: 11 });
  });

  it('el 31 de diciembre de noche en Lima el mes en curso es diciembre, aunque en UTC ya sea enero', () => {
    expect(obtenerMesEnCursoEnLima(ULTIMA_HORA_DEL_ANIO_EN_LIMA)).toEqual({ anio: 2026, mes: 12 });
  });

  it('separa una fecha-hora ISO en la fecha y la hora de Lima', () => {
    expect(separarFechaYHoraLima('2026-12-12T15:30:00Z')).toEqual({ fecha: '2026-12-12', hora: '10:30' });
  });

  it('convierte el valor de un campo de fecha y hora al ISO de la planta, y vacío en null', () => {
    expect(aIsoLima('2026-11-03T10:30')).toBe('2026-11-03T10:30:00-05:00');
    expect(aIsoLima('2026-11-03T10:30:15')).toBe('2026-11-03T10:30:15-05:00');
    expect(aIsoLima('  ')).toBeNull();
    expect(aIsoLima(null)).toBeNull();
  });
});

describe('Mes anterior, mes siguiente y comparación de meses', () => {
  it('antes de enero viene diciembre del año anterior', () => {
    expect(calcularMesAnterior({ anio: 2026, mes: 1 })).toEqual({ anio: 2025, mes: 12 });
    expect(calcularMesAnterior({ anio: 2026, mes: 3 })).toEqual({ anio: 2026, mes: 2 });
  });

  it('después de diciembre viene enero del año siguiente', () => {
    expect(calcularMesSiguiente({ anio: 2026, mes: 12 })).toEqual({ anio: 2027, mes: 1 });
    expect(calcularMesSiguiente({ anio: 2026, mes: 5 })).toEqual({ anio: 2026, mes: 6 });
  });

  it('compara primero el año y después el mes', () => {
    expect(compararMeses({ anio: 2026, mes: 11 }, { anio: 2027, mes: 1 })).toBeLessThan(0);
    expect(compararMeses({ anio: 2026, mes: 11 }, { anio: 2026, mes: 11 })).toBe(0);
    expect(compararMeses({ anio: 2026, mes: 12 }, { anio: 2026, mes: 11 })).toBeGreaterThan(0);
  });
});
