/**
 * Lectura del vencimiento de un JWT, sin verificar la firma: eso lo hace el servidor. El
 * cliente solo necesita saber cuándo vence el `access` para renovarlo a tiempo.
 *
 * Un JWT son tres partes separadas por puntos: `cabecera.contenido.firma`. El contenido es un JSON
 * escrito en Base64URL, y su campo `exp` dice cuándo vence, en segundos.
 * Ejemplo: contenido `{"exp": 1765800000}` → 1765800000000 (milisegundos). Un token ilegible → `null`.
 */
export function leerVencimientoEnMs(token: string): number | null {
  const contenidoEnBase64Url = token.split('.')[1];
  if (!contenidoEnBase64Url) {
    return null;
  }
  try {
    const contenido: unknown = JSON.parse(decodificarBase64Url(contenidoEnBase64Url));
    const vencimientoEnSegundos = (contenido as { exp?: unknown }).exp;
    if (typeof vencimientoEnSegundos !== 'number') {
      return null;
    }
    return vencimientoEnSegundos * 1000;
  } catch {
    return null;
  }
}

/**
 * Base64URL → texto. Base64URL es Base64 con `-` y `_` en lugar de `+` y `/`, y sin el relleno
 * `=` del final; `atob` solo entiende Base64 con su relleno, así que se le devuelven las dos cosas.
 * Ejemplo: 'eyJleHAiOjF9' → '{"exp":1}'.
 */
function decodificarBase64Url(texto: string): string {
  const enBase64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  // Base64 va en bloques de 4 letras: a 'abcdef' (6) le faltan 2 para llegar a 8.
  const letrasQueSobran = enBase64.length % 4;
  let enBase64ConRelleno = enBase64;
  if (letrasQueSobran > 0) {
    const letrasQueFaltan = 4 - letrasQueSobran;
    enBase64ConRelleno = enBase64 + '='.repeat(letrasQueFaltan);
  }
  return atob(enBase64ConRelleno);
}
