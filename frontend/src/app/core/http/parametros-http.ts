import { HttpParams } from '@angular/common/http';

export type ValorParametro = string | number | boolean | null | undefined;

/**
 * Convierte un objeto de filtros en `HttpParams`, omitiendo lo vacío. Los booleanos viajan
 * como `1`/`0`, que es lo que entienden los filtros del backend (`incluir_inactivos=1`).
 * Ejemplo: { rol: 'SUPERVISOR', placa: '', incluir_inactivos: true } → ?rol=SUPERVISOR&incluir_inactivos=1
 */
export function crearParametros(filtros: object = {}): HttpParams {
  let parametros = new HttpParams();
  for (const [clave, valor] of Object.entries(filtros) as [string, ValorParametro][]) {
    if (valor === null || valor === undefined || valor === '') {
      continue;
    }
    parametros = parametros.set(clave, escribirComoTexto(valor));
  }
  return parametros;
}

/** true → '1', false → '0', 2 → '2', 'EXTERNO' → 'EXTERNO'. */
function escribirComoTexto(valor: string | number | boolean): string {
  if (valor === true) {
    return '1';
  }
  if (valor === false) {
    return '0';
  }
  return String(valor);
}
