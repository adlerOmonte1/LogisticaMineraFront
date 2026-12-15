import { EstadoLote, ETIQUETA_ESTADO_LOTE, Lote } from '@models/lote.model';
import type { TonoInsignia } from '../components/insignia-estado/insignia-estado.component';

export interface PresentacionEstado {
  texto: string;
  tono: TonoInsignia;
}

const TONO_POR_ESTADO: Readonly<Record<EstadoLote, TonoInsignia>> = {
  ABIERTO: 'informativo',
  EN_RECORRIDO: 'aviso',
  CERRADO: 'neutro',
};

/** El estado de un lote con su tono; el texto siempre acompaña al color (RNF-M07-11). */
export function presentarEstadoLote(estado: EstadoLote): PresentacionEstado {
  return { texto: ETIQUETA_ESTADO_LOTE[estado], tono: TONO_POR_ESTADO[estado] };
}

/**
 * El estado del lote en su detalle: en recorrido y sin pendientes, el servidor ya lo deja
 * cerrar, y se dice «Listo para cerrar» (maqueta). Los pendientes los calcula el servidor.
 */
export function presentarEstadoDetalle(lote: Pick<Lote, 'estado' | 'pendientes'>): PresentacionEstado {
  if (lote.estado === 'EN_RECORRIDO' && lote.pendientes.length === 0) {
    return { texto: 'Listo para cerrar', tono: 'exito' };
  }
  return presentarEstadoLote(lote.estado);
}
