import { crearToken } from '../../testing/fabricas';
import { leerVencimientoEnMs } from './token-jwt';

describe('leerVencimientoEnMs', () => {
  it('lee el vencimiento (exp) del JWT en milisegundos', () => {
    const token = crearToken(1_800_000_000_000);

    expect(leerVencimientoEnMs(token)).toBe(1_800_000_000_000);
  });

  it('con un token ilegible devuelve null', () => {
    const sinPuntos = 'no-es-un-jwt';
    const contenidoQueNoEsBase64 = 'a.%%%.c';
    const contenidoSinVencimiento = `a.${btoa('{"sub":1}')}.c`;

    expect(leerVencimientoEnMs(sinPuntos)).toBeNull();
    expect(leerVencimientoEnMs(contenidoQueNoEsBase64)).toBeNull();
    expect(leerVencimientoEnMs(contenidoSinVencimiento)).toBeNull();
  });

  it('lee un contenido al que le falta el relleno de Base64URL', () => {
    // '{"exp":1}' en Base64 es 'eyJleHAiOjF9' (12 letras, sin relleno); '{"exp":12}' necesita '=='.
    const sinRelleno = `a.${btoa('{"exp":12}').replace(/=+$/, '')}.c`;

    expect(leerVencimientoEnMs(sinRelleno)).toBe(12_000);
  });
});
