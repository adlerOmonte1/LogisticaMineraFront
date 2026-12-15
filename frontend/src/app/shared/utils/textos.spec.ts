import { crearUsuarioSesion } from '../../testing/fabricas';
import { elegirPalabraSegunCantidad, escribirNombreDelUsuario, unirConComasEY } from './textos';

describe('elegirPalabraSegunCantidad', () => {
  it('usa el singular solo cuando la cantidad es 1', () => {
    expect(elegirPalabraSegunCantidad(1, 'bigbag', 'bigbags')).toBe('bigbag');
    expect(elegirPalabraSegunCantidad(0, 'bigbag', 'bigbags')).toBe('bigbags');
    expect(elegirPalabraSegunCantidad(4, 'bigbag', 'bigbags')).toBe('bigbags');
  });
});

describe('unirConComasEY', () => {
  it('une con comas y una «y» antes de la última palabra', () => {
    expect(unirConComasEY(['Oro', 'Plata', 'Cobre'])).toBe('Oro, Plata y Cobre');
    expect(unirConComasEY(['Oro', 'Plata'])).toBe('Oro y Plata');
  });

  it('con una sola palabra la deja igual, y sin palabras da un texto vacío', () => {
    expect(unirConComasEY(['Oro'])).toBe('Oro');
    expect(unirConComasEY([])).toBe('');
  });
});

describe('escribirNombreDelUsuario', () => {
  it('muestra el nombre completo y, si no lo hay, el usuario', () => {
    const conNombre = crearUsuarioSesion({ nombre_completo: 'Rosa Palomino', username: 'rpalomino' });
    const sinNombre = crearUsuarioSesion({ nombre_completo: '', username: 'rpalomino' });

    expect(escribirNombreDelUsuario(conNombre)).toBe('Rosa Palomino');
    expect(escribirNombreDelUsuario(sinNombre)).toBe('rpalomino');
  });
});
