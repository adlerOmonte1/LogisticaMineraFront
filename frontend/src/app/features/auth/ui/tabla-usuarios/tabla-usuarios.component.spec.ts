import { TestBed } from '@angular/core/testing';
import { UsuarioResumen } from '@models/usuario.model';
import { TablaUsuariosComponent } from './tabla-usuarios.component';

describe('TablaUsuariosComponent', () => {
  it('muestra las insignias de un usuario activo y de uno inactivo', () => {
    const fixture = TestBed.createComponent(TablaUsuariosComponent);
    const usuarioActivo: UsuarioResumen = {
      id: 9,
      username: 'jcondor',
      nombres: 'Juan',
      apellidos: 'Cóndor',
      rol: 'SUPERVISOR',
      is_active: true,
    };
    const usuarioInactivo = { ...usuarioActivo, id: 10, username: 'mrojas', is_active: false };

    fixture.componentRef.setInput('usuarios', [usuarioActivo, usuarioInactivo]);
    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;
    const insignias = Array.from(elemento.querySelectorAll('app-insignia-estado'));
    expect(
      insignias.map((insignia) =>
        Array.from(insignia.querySelector('.insignia')?.childNodes ?? [])
          .filter((nodo) => nodo.nodeType === Node.TEXT_NODE)
          .map((nodo) => nodo.textContent)
          .join('')
          .trim(),
      ),
    ).toEqual(['Activo', 'Inactivo']);
  });
});
