import { CODIGO_ERROR, ErrorApi, esErrorApi } from '@models/error-api.model';

/**
 * Texto de la interfaz para una falla que no trae mensaje del servidor, por ejemplo una falla de
 * programación. Los mensajes del dominio nunca se escriben aquí: llegan del servidor (D-08).
 */
export const TEXTO_DEL_ERROR_INESPERADO = 'No se pudo completar la operación.';

/**
 * Lo que llega a un `catch` o a un `error:` puede no ser un `ErrorApi` (el error normalizado del
 * servidor): una falla de programación, por ejemplo. Si no lo es, se registra en la consola y se
 * informa con un texto de la interfaz, para que el usuario nunca vea una pantalla congelada sin
 * explicación.
 *
 * Ejemplos:
 *   comoErrorApi(new ErrorApi(400, 'PLACA_INVALIDA', 'La placa no existe')) → el mismo error
 *   comoErrorApi(new TypeError('…')) → ErrorApi(0, 'ERROR_INESPERADO', 'No se pudo completar la operación.')
 */
export function comoErrorApi(error: unknown): ErrorApi {
  if (esErrorApi(error)) {
    return error;
  }
  console.error(error);
  return new ErrorApi(0, CODIGO_ERROR.inesperado, TEXTO_DEL_ERROR_INESPERADO);
}
