import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { throwError, timeout } from 'rxjs';

/**
 * Lo más que se espera a que el servidor responda: 30 segundos (DR-7, D-F54). Los pedidos más
 * lentos que piden los requisitos tardan mucho menos: el reconocimiento del ticket, menos de 8 s
 * (RNF-M03-02), y la exportación del consolidado, menos de 5 s (RNF-M08-02).
 */
export const TIEMPO_MAXIMO_DE_ESPERA_MS = 30 * 1000;

/** El texto que lleva la respuesta inventada de un pedido cortado, para reconocerla después. */
const MOTIVO_DEL_CORTE = 'Tiempo de espera agotado';

/**
 * Corta un pedido que no responde en 30 segundos, para que la pantalla no quede esperando sin fin
 * con la señal débil de la planta (DEF-F002). El pedido cortado se cancela de verdad (el navegador
 * lo abandona) y se informa como una falla de red: `status` 0, igual que sin conexión. El
 * interceptor de errores le pone su texto y lo avisa.
 *
 * `timeout({ each })` mide el silencio entre dos avisos del pedido: el navegador avisa al enviarlo
 * y al recibir la respuesta, así que cuenta los 30 s desde que sale hasta que llega.
 */
export const tiempoDeEsperaInterceptor: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion).pipe(
    timeout({
      each: TIEMPO_MAXIMO_DE_ESPERA_MS,
      with: () =>
        throwError(
          () =>
            new HttpErrorResponse({ status: 0, statusText: MOTIVO_DEL_CORTE, url: peticion.urlWithParams }),
        ),
    }),
  );

/** ¿Es la respuesta que este interceptor inventó al cortar un pedido? */
export function esPedidoCortadoPorTiempo(respuesta: HttpErrorResponse): boolean {
  return respuesta.status === 0 && respuesta.statusText === MOTIVO_DEL_CORTE;
}
