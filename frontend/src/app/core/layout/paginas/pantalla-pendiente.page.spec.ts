import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { crearRutaPendiente } from '../rutas-pendientes';

describe('PantallaPendientePage (HU-M01-03 CA01)', () => {
  it('muestra el título de la ruta y la fase en que se construye', async () => {
    const reportes = crearRutaPendiente({
      ruta: 'reportes',
      titulo: 'Reportes',
      fase: 'FB8',
      permiso: 'CONSULTAR',
    });
    // Sin guard: aquí se prueba la página; el permiso lo cubren las pruebas de los guards.
    TestBed.configureTestingModule({
      providers: [provideRouter([{ ...reportes, canActivate: [] }], withComponentInputBinding())],
    });
    const navegador = await RouterTestingHarness.create();

    await navegador.navigateByUrl('/reportes');

    const raiz = navegador.routeNativeElement as HTMLElement;
    expect(raiz.textContent).toContain('Reportes');
    expect(raiz.textContent).toContain('Esta pantalla se construye en la fase FB8');
  });
});
