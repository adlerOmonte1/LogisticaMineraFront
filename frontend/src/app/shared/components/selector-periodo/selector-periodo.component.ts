import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import { Periodo } from '@models/consolidacion.model';
import {
  NOMBRES_DE_LOS_MESES,
  calcularMesAnterior,
  calcularMesSiguiente,
  compararMeses,
} from '@shared/utils/fecha-hora';

/** Años que ofrece el selector hacia atrás desde el límite (o desde el periodo elegido). */
const ANIOS_ATRAS = 5;

/**
 * Mes y año, con flechas para el anterior y el siguiente. Con `limite` (el mes en curso) no
 * ofrece periodos posteriores: la flecha se deshabilita y la lista no los trae (HU-M08-01 CA04).
 * El servidor rechaza un periodo futuro igual, con su mensaje. Presentacional.
 */
@Component({
  selector: 'app-selector-periodo',
  standalone: true,
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './selector-periodo.component.html',
  styleUrl: './selector-periodo.component.scss',
})
export class SelectorPeriodoComponent {
  readonly periodo = input.required<Periodo>();
  /** Último periodo que se puede elegir; sin él, cualquiera. */
  readonly limite = input<Periodo | null>(null);

  readonly cambio = output<Periodo>();

  protected readonly anterior = computed(() => calcularMesAnterior(this.periodo()));
  protected readonly siguiente = computed(() => calcularMesSiguiente(this.periodo()));
  protected readonly haySiguiente = computed(() => {
    const limite = this.limite();
    return limite === null || compararMeses(this.siguiente(), limite) <= 0;
  });

  /** Los meses del año elegido; en el año del límite, solo hasta el mes del límite. */
  protected readonly meses = computed(() => {
    const limite = this.limite();
    const tope = limite && this.periodo().anio === limite.anio ? limite.mes : 12;
    return NOMBRES_DE_LOS_MESES.slice(0, tope).map((nombre, posicion) => ({ mes: posicion + 1, nombre })); // posición 0 → mes 1;
  });

  protected readonly anios = computed(() => {
    const ultimo = this.limite()?.anio ?? this.periodo().anio;
    const primero = Math.min(this.periodo().anio, ultimo - ANIOS_ATRAS);
    return Array.from({ length: ultimo - primero + 1 }, (_, posicion) => ultimo - posicion); // [2026, 2025, …];
  });

  protected elegirMes(mes: number): void {
    this.cambio.emit({ anio: this.periodo().anio, mes });
  }

  /** Al cambiar de año, el mes se recorta al límite si hiciera falta. */
  protected elegirAnio(anio: number): void {
    const limite = this.limite();
    const mes =
      limite && anio === limite.anio ? Math.min(this.periodo().mes, limite.mes) : this.periodo().mes;
    this.cambio.emit({ anio, mes });
  }
}
