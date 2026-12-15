import { HttpErrorResponse } from '@angular/common/http';

import { CODIGO_ERROR, ErrorApi, Inconsistencia, JustificacionFaltante } from '@models/error-api.model';
import { esPedidoCortadoPorTiempo } from '../http/tiempo-de-espera.interceptor';
import { TEXTO_ERROR } from './textos-error';

/** El cuerpo que manda el servidor en todo error (D-23). */
interface CuerpoUniforme {
  codigo: string;
  mensaje: string;
  detalles?: unknown;
}

/** Claves de `detalles` con forma propia: no son errores de un campo de DRF. */
const CLAVES_CON_FORMA_PROPIA = new Set(['campos', 'inconsistencias', 'justificaciones_faltantes']);

/**
 * Convierte cualquier `HttpErrorResponse` en un `ErrorApi`. Es asíncrona porque el error de
 * una descarga llega dentro de un `Blob` que hay que leer.
 *
 * Ejemplos:
 *   sin red (status 0) → ErrorApi(0, 'SIN_CONEXION', 'No hay conexión con el servidor. …')
 *   cortado a los 30 s → ErrorApi(0, 'SIN_CONEXION', 'El servidor no respondió a tiempo. …')
 *   400 con { codigo: 'PLACA_INVALIDA', mensaje: 'La placa no existe' } → ese mismo código y mensaje
 *   502 con una página HTML → ErrorApi(502, 'ERROR_DEL_SERVIDOR', 'El servidor no pudo completar …')
 */
export async function traducirErrorHttp(error: HttpErrorResponse): Promise<ErrorApi> {
  if (esPedidoCortadoPorTiempo(error)) {
    return new ErrorApi(0, CODIGO_ERROR.sinConexion, TEXTO_ERROR.tiempoAgotado);
  }
  if (error.status === 0) {
    return new ErrorApi(0, CODIGO_ERROR.sinConexion, TEXTO_ERROR.sinConexion);
  }
  const cuerpo = await leerCuerpoDeLaRespuesta(error.error);
  if (esCuerpoUniforme(cuerpo)) {
    return crearErrorDesdeCuerpoUniforme(error.status, cuerpo);
  }
  if (error.status >= 500) {
    return new ErrorApi(error.status, CODIGO_ERROR.errorDelServidor, TEXTO_ERROR.servidor);
  }
  return new ErrorApi(error.status, 'ERROR', TEXTO_ERROR.inesperado);
}

/** Reparte `detalles` en las cuatro formas que conoce `ErrorApi` (docs/contrato-api.md §1.3). */
export function crearErrorDesdeCuerpoUniforme(
  status: number,
  { codigo, mensaje, detalles }: CuerpoUniforme,
): ErrorApi {
  let detallesComoRegistro: Record<string, unknown> = {};
  if (esRegistro(detalles)) {
    detallesComoRegistro = detalles;
  }
  return new ErrorApi(
    status,
    codigo,
    mensaje,
    extraerErroresPorCampo(detallesComoRegistro),
    leerListaDeTextos(detallesComoRegistro['campos']),
    leerComoLista<Inconsistencia>(detallesComoRegistro['inconsistencias']),
    leerComoLista<JustificacionFaltante>(detallesComoRegistro['justificaciones_faltantes']),
    detalles ?? null,
  );
}

/**
 * Forma de DRF: `{campo: ["texto", …]}`. Une los textos de cada campo.
 * Ejemplo: { placa: ['Obligatoria.', 'Muy corta.'] } → { placa: 'Obligatoria. Muy corta.' }
 */
function extraerErroresPorCampo(detalles: Record<string, unknown>): Record<string, string> {
  const erroresPorCampo: Record<string, string> = {};
  for (const [campo, valor] of Object.entries(detalles)) {
    if (CLAVES_CON_FORMA_PROPIA.has(campo)) {
      continue;
    }
    const textos = leerListaDeTextos(valor);
    if (textos.length > 0) {
      erroresPorCampo[campo] = textos.join(' ');
    } else if (typeof valor === 'string') {
      erroresPorCampo[campo] = valor;
    }
  }
  return erroresPorCampo;
}

/** El cuerpo puede llegar como objeto, como texto o, en una descarga, dentro de un `Blob`. */
async function leerCuerpoDeLaRespuesta(cuerpo: unknown): Promise<unknown> {
  if (cuerpo instanceof Blob) {
    return leerJsonOVacio(await cuerpo.text());
  }
  if (typeof cuerpo === 'string') {
    return leerJsonOVacio(cuerpo);
  }
  return cuerpo;
}

/** '{"codigo":"X"}' → { codigo: 'X' }; '<html>…' → null. */
function leerJsonOVacio(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

function esCuerpoUniforme(valor: unknown): valor is CuerpoUniforme {
  return esRegistro(valor) && typeof valor['codigo'] === 'string' && typeof valor['mensaje'] === 'string';
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** ['Obligatoria.', 3] → ['Obligatoria.']; 'texto suelto' → []. */
function leerListaDeTextos(valor: unknown): string[] {
  if (!Array.isArray(valor)) {
    return [];
  }
  return valor.filter((elemento): elemento is string => typeof elemento === 'string');
}

function leerComoLista<T>(valor: unknown): T[] {
  if (!Array.isArray(valor)) {
    return [];
  }
  return valor as T[];
}
