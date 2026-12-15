import { Rol } from '@models/rol.model';
import { rolTienePermiso } from '../autorizacion/permisos';
import {
  ACCION_PRINCIPAL,
  NAVEGACION,
  agruparPorSeccion,
  elegirComoSeMarcaActiva,
  elegirEntradasDeLaBarraInferior,
  filtrarEntradasPermitidas,
  obtenerAccionPrincipalPermitida,
} from './navegacion';

/** Las etiquetas del menú que ve un rol, en orden. */
function leerMenuDelRol(rol: Rol): string[] {
  const permitidas = filtrarEntradasPermitidas(NAVEGACION, (permiso) => rolTienePermiso(rol, permiso));
  return permitidas.map((entrada) => entrada.etiqueta);
}

describe('Menú por rol (HU-M01-03 CA01)', () => {
  it('el Supervisor ve solo inicio, ingresos con destares y calendario, trazabilidad y consulta', () => {
    const menu = leerMenuDelRol('SUPERVISOR');

    expect(menu).toEqual(['Inicio', 'Ingresos', 'Destares', 'Calendario', 'Trazabilidad', 'Consulta']);
  });

  it('el Administrativo ve además la consolidación y los catálogos, sin cierre de lotes ni administración', () => {
    const menu = leerMenuDelRol('ADMINISTRATIVO');

    expect(menu).toContain('Consolidación');
    expect(menu).toContain('Catálogos');
    expect(menu).not.toContain('Cierre de lotes');
    expect(menu).not.toContain('Administración');
  });

  it('el Administrador lo ve todo', () => {
    const menu = leerMenuDelRol('ADMINISTRADOR');

    expect(menu.length).toBe(NAVEGACION.length);
  });

  it('agrupa por sección conservando el orden', () => {
    const grupos = agruparPorSeccion(NAVEGACION);

    const secciones = grupos.map((grupo) => grupo.seccion);
    const entradasDeGestion = grupos[1].entradas.map((entrada) => entrada.etiqueta); // [1] es «Gestión»
    expect(secciones).toEqual(['General', 'Gestión']);
    expect(entradasDeGestion).toEqual(['Catálogos', 'Administración']);
  });

  it('la barra inferior del teléfono lleva el registro al centro (docs/pantallas.md §3)', () => {
    const barra = elegirEntradasDeLaBarraInferior(NAVEGACION);

    const etiquetas = barra.map((entrada) => entrada.etiqueta);
    expect(etiquetas).toEqual(['Inicio', 'Ingresos', 'Registrar ingreso', 'Trazabilidad', 'Consulta']);
  });

  it('la acción principal aparece solo si el rol puede registrar', () => {
    const conPermiso = obtenerAccionPrincipalPermitida(() => true);
    const sinPermiso = obtenerAccionPrincipalPermitida(() => false);

    expect(conPermiso).toBe(ACCION_PRINCIPAL);
    expect(sinPermiso).toBeNull();
  });

  it('«Consulta» se marca activa solo en su ruta; las demás, también en sus rutas hijas', () => {
    const consulta = NAVEGACION.find((entrada) => entrada.ruta === '/consulta');
    const trazabilidad = NAVEGACION.find((entrada) => entrada.ruta === '/lotes');

    expect(consulta && elegirComoSeMarcaActiva(consulta)).toEqual({ exact: true });
    expect(trazabilidad && elegirComoSeMarcaActiva(trazabilidad)).toEqual({ exact: false });
  });
});
