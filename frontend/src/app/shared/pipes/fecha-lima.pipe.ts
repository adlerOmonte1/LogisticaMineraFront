import { Pipe, PipeTransform } from '@angular/core';

import { FormatoFecha, escribirFechaEnLima } from '@shared/utils/formatos';

/**
 * Fechas en la vista, con la hora de la planta: `{{ ingreso.fecha_hora_pesaje | fechaLima: 'hora' }}`
 * → '10:30'. La fórmula está en `escribirFechaEnLima` (`shared/utils/formatos.ts`).
 */
@Pipe({ name: 'fechaLima', standalone: true })
export class FechaLimaPipe implements PipeTransform {
  transform(valor: string | null | undefined, formato: FormatoFecha = 'fechaHora'): string {
    return escribirFechaEnLima(valor, formato);
  }
}
