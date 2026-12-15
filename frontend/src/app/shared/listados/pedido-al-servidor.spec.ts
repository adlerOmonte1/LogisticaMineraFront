import { DestroyRef } from '@angular/core';
import { Subject, throwError } from 'rxjs';

import { CODIGO_ERROR, ErrorApi } from '@models/error-api.model';
import { PedidoAlServidor } from './pedido-al-servidor';

/** Un DestroyRef de mentira: guarda lo que hay que hacer al cerrar la pantalla para llamarlo a mano. */
function crearCierreDePantallaFalso(): { destroyRef: DestroyRef; cerrarLaPantalla: () => void } {
  let alCerrar: () => void = () => undefined;
  const destroyRef = {
    onDestroy: (accion: () => void) => {
      alCerrar = accion;
      return () => undefined;
    },
  } as DestroyRef;
  return { destroyRef, cerrarLaPantalla: () => alCerrar() };
}

describe('PedidoAlServidor: respuesta y errores', () => {
  it('guarda la respuesta y deja de cargar', () => {
    const pedido = new PedidoAlServidor<string>();
    const servidor = new Subject<string>();

    pedido.pedir(servidor);
    const cargabaMientrasEsperaba = pedido.cargando();
    servidor.next('calendario de diciembre');

    expect(cargabaMientrasEsperaba).toBeTrue();
    expect(pedido.respuesta()).toBe('calendario de diciembre');
    expect(pedido.cargando()).toBeFalse();
  });

  it('muestra literal el mensaje del servidor cuando el pedido falla', () => {
    const pedido = new PedidoAlServidor<string>();
    const rechazo = new ErrorApi(404, 'NO_ENCONTRADO', 'El ingreso no existe');

    pedido.pedir(throwError(() => rechazo));

    expect(pedido.error()).toBe(rechazo);
    expect(pedido.cargando()).toBeFalse();
  });

  it('una falla de programación se muestra con el aviso de la interfaz', () => {
    spyOn(console, 'error');
    const pedido = new PedidoAlServidor<string>();

    pedido.pedir(throwError(() => new TypeError('falla')));

    expect(pedido.error()?.codigo).toBe(CODIGO_ERROR.inesperado);
  });

  it('llama a alRecibir con la respuesta, para lo que la pantalla hace además de mostrarla', () => {
    const pedido = new PedidoAlServidor<number>();
    const servidor = new Subject<number>();
    const recibidas: number[] = [];

    pedido.pedir(servidor, (respuesta) => recibidas.push(respuesta));
    servidor.next(12);

    expect(recibidas).toEqual([12]);
  });
});

describe('PedidoAlServidor: cancelación', () => {
  it('una respuesta lenta de un pedido anterior no pisa a la del pedido nuevo', () => {
    const pedido = new PedidoAlServidor<string>();
    const pedidoDeNoviembre = new Subject<string>();
    const pedidoDeDiciembre = new Subject<string>();

    pedido.pedir(pedidoDeNoviembre);
    pedido.pedir(pedidoDeDiciembre);
    pedidoDeDiciembre.next('diciembre');
    pedidoDeNoviembre.next('noviembre');

    expect(pedido.respuesta()).toBe('diciembre');
    expect(pedidoDeNoviembre.observed).toBeFalse();
  });

  it('al cerrarse la pantalla cancela el pedido que estaba en curso', () => {
    const { destroyRef, cerrarLaPantalla } = crearCierreDePantallaFalso();
    const pedido = new PedidoAlServidor<string>(destroyRef);
    const servidor = new Subject<string>();

    pedido.pedir(servidor);
    cerrarLaPantalla();

    expect(servidor.observed).toBeFalse();
    expect(pedido.cargando()).toBeFalse();
  });
});
