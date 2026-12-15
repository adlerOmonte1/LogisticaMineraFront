import { CODIGO_ERROR, ErrorApi } from '@models/error-api.model';
import { TEXTO_DEL_ERROR_INESPERADO, comoErrorApi } from './errores';

describe('comoErrorApi', () => {
  it('deja pasar sin tocarlo un error que ya viene normalizado del servidor', () => {
    const errorDelServidor = new ErrorApi(400, 'PLACA_INVALIDA', 'La placa no existe');

    const resultado = comoErrorApi(errorDelServidor);

    expect(resultado).toBe(errorDelServidor);
  });

  it('convierte una falla de programación en el aviso de la interfaz y la registra en la consola', () => {
    spyOn(console, 'error');

    const resultado = comoErrorApi(new TypeError('falla'));

    expect(resultado.codigo).toBe(CODIGO_ERROR.inesperado);
    expect(resultado.mensaje).toBe(TEXTO_DEL_ERROR_INESPERADO);
    expect(console.error).toHaveBeenCalled();
  });
});
