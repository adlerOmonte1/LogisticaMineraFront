import { UsuarioSesion } from '@models/usuario.model';

/**
 * Elige la palabra en singular o en plural según la cantidad, sin escribir la cantidad. Sirve
 * cuando la cifra va aparte (por ejemplo, en negrita).
 *
 * Ejemplos:
 *   elegirPalabraSegunCantidad(1, 'ingreso', 'ingresos') → 'ingreso'
 *   elegirPalabraSegunCantidad(3, 'ingreso', 'ingresos') → 'ingresos'
 *   elegirPalabraSegunCantidad(0, 'ingreso', 'ingresos') → 'ingresos'
 */
export function elegirPalabraSegunCantidad(cantidad: number, singular: string, plural: string): string {
  if (cantidad === 1) {
    return singular;
  }
  return plural;
}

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
  const palabra = elegirPalabraSegunCantidad(cantidad, singular, plural);
  return `${cantidad} ${palabra}`;
}

/**
 * Une una lista de palabras como se escribe en español: con comas y una «y» antes de la última.
 *
 * Ejemplos:
 *   unirConComasEY(['Oro']) → 'Oro'
 *   unirConComasEY(['Oro', 'Plata']) → 'Oro y Plata'
 *   unirConComasEY(['Oro', 'Plata', 'Cobre']) → 'Oro, Plata y Cobre'
 *   unirConComasEY([]) → ''
 */
export function unirConComasEY(palabras: readonly string[]): string {
  if (palabras.length <= 1) {
    return palabras.join(''); // [] → ''; ['Oro'] → 'Oro'
  }
  const todasMenosLaUltima = palabras.slice(0, palabras.length - 1); // ['Oro', 'Plata']
  const ultima = palabras[palabras.length - 1]; // 'Cobre'
  return `${todasMenosLaUltima.join(', ')} y ${ultima}`; // 'Oro, Plata y Cobre'
}

/**
 * El nombre con el que se muestra a un usuario: su nombre completo o, si no lo tiene, su usuario.
 *
 * Ejemplos:
 *   nombre_completo 'Rosa Palomino', username 'rpalomino' → 'Rosa Palomino'
 *   nombre_completo '', username 'rpalomino' → 'rpalomino'
 */
export function escribirNombreDelUsuario(usuario: UsuarioSesion): string {
  if (usuario.nombre_completo) {
    return usuario.nombre_completo;
  }
  return usuario.username;
}
