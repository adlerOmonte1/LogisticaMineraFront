import { TestBed } from '@angular/core/testing';

import { DEFINICION_PERMISOS } from '@core/autorizacion/permisos';
import { ROLES } from '@models/rol.model';
import { PermisosPage } from './permisos.page';

describe('PermisosPage', () => {
  it('dibuja una fila por operación y una columna por rol', () => {
    const fixture = TestBed.createComponent(PermisosPage);
    fixture.detectChanges();
    const elemento: HTMLElement = fixture.nativeElement;
    expect(elemento.querySelectorAll('tr.mat-mdc-row').length).toBe(DEFINICION_PERMISOS.length);
    expect(elemento.querySelectorAll('th').length).toBe(4);
    const filas = elemento.querySelectorAll('tr.mat-mdc-row');
    DEFINICION_PERMISOS.forEach((permiso, indiceFila) => {
      const celdas = filas[indiceFila].querySelectorAll('td');
      expect(celdas[0].textContent?.trim()).toBe(permiso.descripcion);
      ROLES.forEach((rol, indiceRol) => {
        const icono = celdas[indiceRol + 1].querySelector('mat-icon');
        expect(icono?.getAttribute('aria-label'))
          .withContext(permiso.descripcion + ' / ' + rol)
          .toBe(permiso.roles.includes(rol) ? 'Permitido' : 'No permitido');
      });
    });
  });
  it('solo muestra permiso al Administrador para anular un ingreso', () => {
    const fixture = TestBed.createComponent(PermisosPage);
    fixture.detectChanges();
    const elemento: HTMLElement = fixture.nativeElement;
    const filas = Array.from(elemento.querySelectorAll<HTMLTableRowElement>('tr.mat-mdc-row'));

    const fila = filas.find(
      (filaDePermiso) => filaDePermiso.cells[0].textContent?.trim() === 'Anular un ingreso',
    );

    expect(fila).toBeDefined();
    expect(fila?.querySelectorAll('[aria-label="Permitido"]').length).toBe(1);
    expect(fila?.querySelector('.mat-column-ADMINISTRADOR [aria-label="Permitido"]')).toBeTruthy();
  });
});
