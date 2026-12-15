import { Pipe, PipeTransform } from '@angular/core';

import { escribirToneladas } from '@shared/utils/formatos';

/**
 * Toneladas en la vista: `{{ ingreso.peso_neto_tn | toneladas }}` → '32.40 t'. La fórmula está en
 * `escribirToneladas` (`shared/utils/formatos.ts`), que también usa el TypeScript que arma textos.
 */
@Pipe({ name: 'toneladas', standalone: true })
export class ToneladasPipe implements PipeTransform {
  transform(valor: string | number | null | undefined, conUnidad = true): string {
    return escribirToneladas(valor, conUnidad);
  }
}
