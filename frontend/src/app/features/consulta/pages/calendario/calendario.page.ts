import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subscription } from 'rxjs';

import { comoErrorApi } from '@core/errores/error-inesperado';
import { CalendarioMes, DiaCalendario } from '@models/consulta.model';
import { ErrorApi } from '@models/error-api.model';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EstadoVacioComponent } from '@shared/components/estado-vacio/estado-vacio.component';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import {
  NOMBRES_CORTOS_DE_LOS_DIAS,
  obtenerNombreDelMes,
  separarFechaYHoraLima,
} from '@shared/utils/fecha-hora';
import { escribirCantidadEnSingularOPlural } from '@shared/utils/textos';
import { ConsultaApiService } from '../../data-access/consulta-api.service';
import { TablaIngresosComponent } from '../../ui/tabla-ingresos/tabla-ingresos.component';

/**
 * Calendario de llegadas (HU-M07-03). Muestra cada día del mes con sus ingresos y toneladas
 * escritos como texto. Los días con ingresos En proceso o con anulados llevan icono y palabra, no
 * solo color (RNF-M07-11). Al tocar un día, sus ingresos se listan debajo de la cuadrícula.
 */
@Component({
  selector: 'app-calendario',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    AvisoErrorComponent,
    EncabezadoPaginaComponent,
    EstadoVacioComponent,
    TablaIngresosComponent,
    ToneladasPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendario.page.html',
  styleUrl: './calendario.page.scss',
})
export class CalendarioPage implements OnInit, OnDestroy {
  private readonly consultaApi = inject(ConsultaApiService);

  /** El pedido al servidor que todavía no respondió. Se cancela si el usuario cambia de mes antes. */
  private pedidoEnCurso: Subscription | null = null;

  // 1. Datos que muestra la pantalla

  protected readonly nombresCortosDeLosDias = NOMBRES_CORTOS_DE_LOS_DIAS;
  protected readonly anioMostrado = signal(0); // 2026
  protected readonly mesMostrado = signal(0); // 1 = enero … 12 = diciembre
  protected readonly calendarioDelMes = signal<CalendarioMes | null>(null); // lo que respondió el servidor
  protected readonly diaSeleccionado = signal<number | null>(null); // 9 si se tocó el día 9; null si no se tocó ninguno
  protected readonly cargandoCalendario = signal(false);
  protected readonly errorDelServidor = signal<ErrorApi | null>(null);

  // 2. Valores calculados: se vuelven a calcular solos cuando cambian el año o el mes

  /** Ejemplo: año 2026 y mes 12 → «Diciembre de 2026». */
  protected readonly tituloDelMes = computed(() => {
    if (this.anioMostrado() === 0) {
      return ''; // todavía no se eligió ningún mes
    }
    const nombreDelMes = obtenerNombreDelMes(this.mesMostrado()); // 'Diciembre'
    return `${nombreDelMes} de ${this.anioMostrado()}`;
  });

  /**
   * Una lista con un número por cada casilla vacía que va antes del día 1. La vista dibuja una
   * casilla por cada número. Ejemplo: noviembre de 2026 empieza en domingo → [1, 2, 3, 4, 5, 6].
   */
  protected readonly casillasVaciasAntesDelDia1 = computed(() => {
    const cantidad = contarCasillasVaciasAntesDelDia1(this.anioMostrado(), this.mesMostrado());
    const casillas: number[] = [];
    for (let numero = 1; numero <= cantidad; numero++) {
      casillas.push(numero);
    }
    return casillas;
  });

  // 3. Al abrir y al cerrar la pantalla

  ngOnInit(): void {
    this.mostrarMesActual();
  }

  ngOnDestroy(): void {
    this.cancelarPedidoEnCurso();
  }

  // 4. Acciones del usuario, en el orden en que aparecen en pantalla

  /** Botón «Mes actual». El mes se toma con la hora de Lima, no con la del teléfono. */
  protected mostrarMesActual(): void {
    const fechaDeHoy = separarFechaYHoraLima(new Date().toISOString()).fecha; // '2026-12-12'
    const anio = Number(fechaDeHoy.slice(0, 4)); // 2026
    const mes = Number(fechaDeHoy.slice(5, 7)); // 12
    this.mostrarMes(anio, mes);
  }

  /** Flecha «Mes anterior». */
  protected mostrarMesAnterior(): void {
    let anio = this.anioMostrado();
    let mes = this.mesMostrado() - 1;
    if (mes === 0) {
      // Antes de enero viene diciembre del año anterior
      mes = 12;
      anio = anio - 1;
    }
    this.mostrarMes(anio, mes);
  }

  /** Flecha «Mes siguiente». */
  protected mostrarMesSiguiente(): void {
    let anio = this.anioMostrado();
    let mes = this.mesMostrado() + 1;
    if (mes === 13) {
      // Después de diciembre viene enero del año siguiente
      mes = 1;
      anio = anio + 1;
    }
    this.mostrarMes(anio, mes);
  }

  /** Tocar una casilla del calendario: se piden al servidor los ingresos de ese día. */
  protected mostrarIngresosDelDia(dia: DiaCalendario): void {
    this.diaSeleccionado.set(this.extraerNumeroDelDia(dia.fecha));
    this.pedirCalendarioAlServidor();
  }

  // 5. Textos y preguntas que usa la vista

  /** Ejemplo: '2026-12-09' → 9. Se lee del texto para que la zona horaria no cambie el día. */
  protected extraerNumeroDelDia(fecha: string): number {
    const textoDelDia = fecha.slice(8, 10); // '09'
    return Number(textoDelDia); // 9
  }

  protected esElDiaSeleccionado(dia: DiaCalendario): boolean {
    return this.diaSeleccionado() === this.extraerNumeroDelDia(dia.fecha);
  }

  /** Ejemplos: 1 → «1 ingreso»; 3 → «3 ingresos». */
  protected escribirCantidadDeIngresos(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'ingreso', 'ingresos');
  }

  /** Ejemplos: 1 → «1 día con llegadas»; 2 → «2 días con llegadas». */
  protected escribirCantidadDeDiasConLlegadas(cantidad: number): string {
    return escribirCantidadEnSingularOPlural(cantidad, 'día con llegadas', 'días con llegadas');
  }

  /**
   * Lo que lee en voz alta un lector de pantalla al llegar a una casilla.
   * Ejemplo: «5: 1 ingreso, 9.00 t, con anulados».
   */
  protected describirDiaParaLectorDePantalla(dia: DiaCalendario): string {
    const numeroDelDia = this.extraerNumeroDelDia(dia.fecha); // 5
    const cantidadDeIngresos = this.escribirCantidadDeIngresos(dia.ingresos); // '1 ingreso'
    const partes = [`${numeroDelDia}: ${cantidadDeIngresos}`];
    if (dia.ingresos > 0) {
      partes.push(`${dia.toneladas} t`);
    }
    if (dia.con_en_proceso) {
      partes.push('con ingresos en proceso');
    }
    if (dia.con_anulados) {
      partes.push('con anulados');
    }
    return partes.join(', ');
  }

  // 6. Comunicación con el servidor

  /** Cambia el mes que se ve, quita el día seleccionado y pide los datos del mes nuevo. */
  private mostrarMes(anio: number, mes: number): void {
    this.anioMostrado.set(anio);
    this.mesMostrado.set(mes);
    this.diaSeleccionado.set(null);
    this.pedirCalendarioAlServidor();
  }

  /**
   * Pide el mes que se está mostrando y, si hay un día seleccionado, también sus ingresos.
   * Si el usuario cambia de mes antes de que responda el servidor, el pedido anterior se cancela:
   * así nunca se muestra un mes que ya no es el elegido.
   */
  private pedirCalendarioAlServidor(): void {
    this.cancelarPedidoEnCurso();
    this.cargandoCalendario.set(true);
    this.errorDelServidor.set(null);

    this.pedidoEnCurso = this.consultaApi
      .obtenerCalendarioDelMes(this.anioMostrado(), this.mesMostrado(), this.diaSeleccionado())
      .subscribe({
        next: (calendario) => {
          this.calendarioDelMes.set(calendario);
          this.cargandoCalendario.set(false);
        },
        error: (error: unknown) => {
          this.errorDelServidor.set(comoErrorApi(error));
          this.cargandoCalendario.set(false);
        },
      });
  }

  private cancelarPedidoEnCurso(): void {
    if (this.pedidoEnCurso !== null) {
      this.pedidoEnCurso.unsubscribe();
      this.pedidoEnCurso = null;
    }
  }
}

// Fórmula de apoyo: no usa Angular y tiene su propia prueba

/**
 * Cuántas casillas vacías van antes del día 1, con la semana empezando en lunes.
 * Ejemplos: diciembre de 2026 empieza en martes → 1; noviembre de 2026 empieza en domingo → 6.
 */
export function contarCasillasVaciasAntesDelDia1(anio: number, mes: number): number {
  // getUTCDay() numera los días así: 0 = domingo, 1 = lunes, …, 6 = sábado.
  // Se usa UTC para que la zona horaria del teléfono no mueva el día.
  const primerDiaDelMes = new Date(Date.UTC(anio, mes - 1, 1));
  const diaDeLaSemana = primerDiaDelMes.getUTCDay();
  if (diaDeLaSemana === 0) {
    return 6; // el domingo es la última columna: van 6 casillas vacías antes
  }
  return diaDeLaSemana - 1; // lunes → 0, martes → 1, …, sábado → 5
}
