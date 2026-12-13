import { cambiosRespectoDe } from './cambios';
import { NOMBRES_CORTOS_DE_LOS_DIAS, NOMBRES_DE_LOS_MESES, obtenerNombreDelMes } from './fecha-hora';
import { normalizarPlaca } from './placa';
import { escribirCantidadEnSingularOPlural } from './textos';

interface Valor {
  placa: string;
  capacidad_tn: string;
  transportista: number | null;
}

describe('cambiosRespectoDe', () => {
  it('devuelve solo lo que cambió, sin distinguir null de vacío ni espacios', () => {
    const original: Valor = { placa: 'ABC-123', capacidad_tn: '30.00', transportista: null };
    expect(
      cambiosRespectoDe<Valor>(original, { placa: 'ABC-123 ', capacidad_tn: '32.00', transportista: null }),
    ).toEqual({
      capacidad_tn: '32.00',
    });
    expect(cambiosRespectoDe<Valor>(original, { ...original })).toEqual({});
  });
});

describe('normalizarPlaca', () => {
  it('pasa a mayúsculas y quita espacios, sin validar el formato', () => {
    expect(normalizarPlaca(' abc 123 ')).toBe('ABC123');
    expect(normalizarPlaca('a1b-2c3')).toBe('A1B-2C3');
  });
});

describe('escribirCantidadEnSingularOPlural', () => {
  it('usa el singular solo cuando la cantidad es 1', () => {
    expect(escribirCantidadEnSingularOPlural(1, 'ingreso', 'ingresos')).toBe('1 ingreso');
    expect(escribirCantidadEnSingularOPlural(3, 'ingreso', 'ingresos')).toBe('3 ingresos');
    expect(escribirCantidadEnSingularOPlural(0, 'ingreso', 'ingresos')).toBe('0 ingresos');
  });
});

describe('nombres de meses y días', () => {
  it('el mes 1 es Enero y el 12 es Diciembre', () => {
    expect(obtenerNombreDelMes(1)).toBe('Enero');
    expect(obtenerNombreDelMes(12)).toBe('Diciembre');
    expect(NOMBRES_DE_LOS_MESES.length).toBe(12);
  });

  it('la semana tiene siete días y empieza en lunes', () => {
    expect(NOMBRES_CORTOS_DE_LOS_DIAS.length).toBe(7);
    expect(NOMBRES_CORTOS_DE_LOS_DIAS[0]).toBe('Lun');
    expect(NOMBRES_CORTOS_DE_LOS_DIAS[6]).toBe('Dom');
  });
});
