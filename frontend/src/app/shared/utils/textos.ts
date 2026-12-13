/**
 * Escribe una cantidad con su palabra en singular o en plural, según corresponda.
 *
 * Ejemplos:
 *   escribirCantidadEnSingularOPlural(1, 'ingreso', 'ingresos') → '1 ingreso'
 *   escribirCantidadEnSingularOPlural(3, 'ingreso', 'ingresos') → '3 ingresos'
 *   escribirCantidadEnSingularOPlural(0, 'ingreso', 'ingresos') → '0 ingresos'
 */
export function escribirCantidadEnSingularOPlural(
  cantidad: number,
  singular: string,
  plural: string,
): string {
  if (cantidad === 1) {
    return `1 ${singular}`;
  }
  return `${cantidad} ${plural}`;
}
