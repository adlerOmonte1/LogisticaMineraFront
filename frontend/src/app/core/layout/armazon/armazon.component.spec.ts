import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { Rol } from '@models/rol.model';
import { crearRespuestaLogin } from '../../../testing/fabricas';
import { ConsultaCabeceraApiService } from '../../consulta/consulta-cabecera-api.service';
import { AutenticacionService } from '../../sesion/autenticacion.service';
import { SesionService } from '../../sesion/sesion.service';
import { ArmazonComponent } from './armazon.component';

describe('ArmazonComponent (HU-M01-03 CA01)', () => {
  let autenticacion: jasmine.SpyObj<AutenticacionService>;
  let consultaCabeceraApi: jasmine.SpyObj<ConsultaCabeceraApiService>;

  interface OpcionesDelArmazon {
    debeCambiarClave?: boolean;
    enTelefono?: boolean;
  }

  /** Abre el armazón con la sesión de `rol`, como en un escritorio salvo que se pida el teléfono. */
  function abrirArmazonComo(rol: Rol, opciones: OpcionesDelArmazon = {}) {
    autenticacion = jasmine.createSpyObj<AutenticacionService>('AutenticacionService', ['cerrarSesion']);
    autenticacion.cerrarSesion.and.returnValue(of(undefined));
    consultaCabeceraApi = jasmine.createSpyObj<ConsultaCabeceraApiService>('ConsultaCabeceraApiService', [
      'obtenerAvisosPendientes',
      'buscarIngresoOPlacaPorTexto',
    ]);
    consultaCabeceraApi.obtenerAvisosPendientes.and.returnValue(
      of({ cantidad: 0, avisos: [], mensaje: 'No hay nada pendiente' }),
    );
    const anchoDePantalla = jasmine.createSpyObj<BreakpointObserver>('BreakpointObserver', ['observe']);
    const estado: BreakpointState = { matches: opciones.enTelefono === true, breakpoints: {} };
    anchoDePantalla.observe.and.returnValue(of(estado));
    TestBed.configureTestingModule({
      imports: [ArmazonComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AutenticacionService, useValue: autenticacion },
        { provide: ConsultaCabeceraApiService, useValue: consultaCabeceraApi },
        { provide: BreakpointObserver, useValue: anchoDePantalla },
      ],
    });
    const respuesta = crearRespuestaLogin(rol, { debe_cambiar_clave: opciones.debeCambiarClave === true });
    TestBed.inject(SesionService).guardarSesionIniciada(respuesta);
    const fixture = TestBed.createComponent(ArmazonComponent);
    fixture.detectChanges();
    return { fixture, raiz: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => localStorage.clear());

  function leerEnlacesDelMenu(raiz: HTMLElement): string[] {
    const textos = [...raiz.querySelectorAll('.menu__enlace .menu__texto')];
    return textos.map((texto) => texto.textContent?.trim() ?? '');
  }

  it('construye el menú con el rol de la sesión', () => {
    const { raiz } = abrirArmazonComo('SUPERVISOR');

    const enlaces = leerEnlacesDelMenu(raiz);

    expect(enlaces).toEqual(['Inicio', 'Ingresos', 'Destares', 'Calendario', 'Trazabilidad', 'Consulta']);
  });

  it('oculta el menú mientras la contraseña temporal esté pendiente (HU-M01-01 CA09)', () => {
    const { raiz } = abrirArmazonComo('ADMINISTRADOR', { debeCambiarClave: true });

    expect(raiz.querySelector('app-menu-lateral')).toBeNull();
  });

  it('la cabecera trae la búsqueda y la campana de avisos (HU-M07-02 CA16, HU-M07-04 CA06)', () => {
    const { raiz } = abrirArmazonComo('SUPERVISOR');

    expect(raiz.querySelector('app-busqueda-cabecera')).not.toBeNull();
    expect(raiz.querySelector('app-campana-avisos')).not.toBeNull();
    expect(consultaCabeceraApi.obtenerAvisosPendientes).toHaveBeenCalled();
  });

  it('con la contraseña temporal pendiente no hay búsqueda ni avisos, y no se piden', () => {
    const { raiz } = abrirArmazonComo('ADMINISTRADOR', { debeCambiarClave: true });

    expect(raiz.querySelector('app-busqueda-cabecera')).toBeNull();
    expect(raiz.querySelector('app-campana-avisos')).toBeNull();
    expect(consultaCabeceraApi.obtenerAvisosPendientes).not.toHaveBeenCalled();
  });

  it('en tableta y escritorio el menú queda fijo al lado, sin botón de menú ni barra inferior', () => {
    const { raiz } = abrirArmazonComo('SUPERVISOR');

    expect(raiz.querySelector('.menu--fijo')).not.toBeNull();
    expect(raiz.querySelector('[aria-label="Abrir el menú"]')).toBeNull();
    expect(raiz.querySelector('app-barra-inferior')).toBeNull();
  });

  it('en el teléfono el menú se abre con su botón y aparece la barra inferior (RNF-M03-07)', () => {
    const { raiz } = abrirArmazonComo('SUPERVISOR', { enTelefono: true });

    expect(raiz.querySelector('.menu--fijo')).toBeNull();
    expect(raiz.querySelector('[aria-label="Abrir el menú"]')).not.toBeNull();
    expect(raiz.querySelector('app-barra-inferior')).not.toBeNull();
  });

  it('cierra la sesión desde el menú del usuario', () => {
    const { fixture } = abrirArmazonComo('ADMINISTRADOR');

    fixture.componentInstance.cerrarSesion();

    expect(autenticacion.cerrarSesion).toHaveBeenCalled();
  });
});
