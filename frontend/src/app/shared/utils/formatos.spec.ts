import { TEXTO_SIN_DATO, escribirFechaEnLima, escribirToneladas } from './formatos';

describe('escribirToneladas', () => {
  it('escribe dos decimales y la unidad', () => {
    expect(escribirToneladas('32.4')).toBe('32.40 t');
    expect(escribirToneladas(12)).toBe('12.00 t');
  });

  it('sin la unidad, deja solo la cifra', () => {
    expect(escribirToneladas('32.4', false)).toBe('32.40');
  });

  it('sin dato o con un dato que no es número, muestra una raya', () => {
    expect(escribirToneladas(null)).toBe(TEXTO_SIN_DATO);
    expect(escribirToneladas('')).toBe(TEXTO_SIN_DATO);
    expect(escribirToneladas('abc')).toBe(TEXTO_SIN_DATO);
  });
});

describe('escribirFechaEnLima', () => {
  it('muestra día y hora de Lima', () => {
    expect(escribirFechaEnLima('2026-12-12T15:30:00Z')).toBe('12/12/2026 10:30');
    expect(escribirFechaEnLima('2026-12-12T15:30:00Z', 'hora')).toBe('10:30');
  });

  it('una fecha sola no se corre al día anterior por la zona horaria', () => {
    expect(escribirFechaEnLima('2026-12-01', 'fecha')).toBe('01/12/2026');
  });

  it('a la medianoche de Lima ya muestra el día siguiente', () => {
    expect(escribirFechaEnLima('2026-12-13T05:00:00Z', 'fecha')).toBe('13/12/2026');
  });

  it('sin dato o con un texto que no es fecha, muestra una raya', () => {
    expect(escribirFechaEnLima(null)).toBe(TEXTO_SIN_DATO);
    expect(escribirFechaEnLima('no es fecha')).toBe(TEXTO_SIN_DATO);
  });
});
