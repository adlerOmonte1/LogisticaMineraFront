import { MARGEN_RENOVACION_MS, debeRenovar } from './politica-renovacion';

describe('debeRenovar (D-F20)', () => {
  /** La hora fija de las pruebas, en milisegundos. */
  const ahora = 1_000_000_000;
  const UN_MINUTO_MS = 60_000;

  it('renueva si el access está por vencer y el usuario trabajó dentro del margen', () => {
    expect(
      debeRenovar({
        ahora,
        vencimientoAccess: ahora + 2 * UN_MINUTO_MS,
        ultimaActividad: ahora - UN_MINUTO_MS,
      }),
    ).toBeTrue();
  });

  it('no renueva si falta mucho para que venza', () => {
    expect(
      debeRenovar({ ahora, vencimientoAccess: ahora + 20 * UN_MINUTO_MS, ultimaActividad: ahora }),
    ).toBeFalse();
  });

  it('no renueva a un usuario inactivo: la sesión debe expirar (HU-M01-01 CA06)', () => {
    expect(
      debeRenovar({
        ahora,
        vencimientoAccess: ahora + UN_MINUTO_MS,
        ultimaActividad: ahora - MARGEN_RENOVACION_MS - 1,
      }),
    ).toBeFalse();
  });

  it('no renueva un token vencido ni uno ilegible: decide el servidor', () => {
    expect(debeRenovar({ ahora, vencimientoAccess: ahora - 1, ultimaActividad: ahora })).toBeFalse();
    expect(debeRenovar({ ahora, vencimientoAccess: null, ultimaActividad: ahora })).toBeFalse();
  });
});
