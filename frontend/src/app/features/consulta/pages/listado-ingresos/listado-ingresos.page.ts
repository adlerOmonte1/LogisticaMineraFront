import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize, tap } from 'rxjs';

import { SiPuedeDirective } from '@core/autorizacion/si-puede.directive';
import { TiposMineralApiService } from '@core/catalogo/tipos-mineral-api.service';
import { DescargaService } from '@core/http/descarga.service';
import { NotificacionService } from '@core/notificacion/notificacion.service';
import { FilaIngreso, FiltroListado, ResultadoConsulta } from '@models/consulta.model';
import { EstadoIngreso } from '@models/ingreso.model';
import { TipoMineral } from '@models/tipo-mineral.model';
import { ETIQUETA_TITULARIDAD, Titularidad } from '@models/vehiculo.model';
import { BarraFiltrosComponent } from '@shared/components/barra-filtros/barra-filtros.component';
import {
  ControlSegmentadoComponent,
  OpcionSegmento,
} from '@shared/components/control-segmentado/control-segmentado.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { MarcoListadoComponent } from '@shared/components/marco-listado/marco-listado.component';
import { crearListadoPaginado } from '@shared/listados/listado-paginado';
import { FechaLimaPipe } from '@shared/pipes/fecha-lima.pipe';
import { ToneladasPipe } from '@shared/pipes/toneladas.pipe';
import { elegirPalabraSegunCantidad } from '@shared/utils/textos';
import { ConsultaApiService } from '../../data-access/consulta-api.service';
import { TablaIngresosComponent } from '../../ui/tabla-ingresos/tabla-ingresos.component';

const ESTADO_PLURAL: Readonly<Record<EstadoIngreso, string>> = {
  REGISTRADO: 'Registrados',
  EN_PROCESO: 'En proceso',
  ANULADO: 'Anulados',
};

const FILTRO_INICIAL: FiltroListado = {
  fecha_desde: '',
  fecha_hasta: '',
  tipo_mineral: null,
  titularidad: null,
  estado: null,
  q: '',
};

/**
 * Listado de ingresos (HU-M07-02): descendente y paginado, con filtros combinables, los totales
 * del conjunto completo —sin contar anulados ni En proceso— y, para gestión, la exportación en
 * CSV. Sin fechas, el servidor presenta el mes en curso y la pantalla lo dice (CA08). Un rango
 * inverso, un conjunto vacío o una exportación vacía vuelven con el mensaje del servidor.
 */
@Component({
  selector: 'app-listado-ingresos',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    SiPuedeDirective,
    BarraFiltrosComponent,
    ControlSegmentadoComponent,
    EncabezadoPaginaComponent,
    MarcoListadoComponent,
    TablaIngresosComponent,
    FechaLimaPipe,
    ToneladasPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './listado-ingresos.page.html',
})
export class ListadoIngresosPage implements OnInit {
  private readonly api = inject(ConsultaApiService);
  private readonly tiposMineral = inject(TiposMineralApiService);
  private readonly descarga = inject(DescargaService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly titularidades = Object.entries(ETIQUETA_TITULARIDAD) as [Titularidad, string][];
  protected readonly minerales = signal<TipoMineral[]>([]);
  /** Última respuesta completa: de ella salen los totales y el rango que aplicó el servidor. */
  protected readonly resultado = signal<ResultadoConsulta | null>(null);
  protected readonly exportando = signal(false);

  protected readonly listado = crearListadoPaginado<FilaIngreso, FiltroListado>(
    (filtro, pagina) =>
      this.api
        .listarIngresosConFiltros(filtro, pagina)
        .pipe(tap((respuesta) => this.resultado.set(respuesta))),
    FILTRO_INICIAL,
  );

  /**
   * El estado como control segmentado (maqueta). La cantidad de cada estado sale de los totales
   * del servidor y solo se muestra sin estado elegido, cuando describe el mismo conjunto.
   */
  protected readonly opcionesEstado = computed<OpcionSegmento<EstadoIngreso | null>[]>(() => {
    const totales = this.listado.filtro().estado === null ? this.resultado()?.totales : undefined;
    const cantidad: Readonly<Record<EstadoIngreso, number | undefined>> = {
      REGISTRADO: totales?.registrados,
      EN_PROCESO: totales?.en_proceso,
      ANULADO: totales?.anulados,
    };
    return [
      { valor: null, texto: 'Todos' },
      ...(['REGISTRADO', 'EN_PROCESO', 'ANULADO'] as const).map((estado) => ({
        valor: estado,
        texto: ESTADO_PLURAL[estado],
        cantidad: cantidad[estado] ?? null,
      })),
    ];
  });

  /** Cuántos filtros hay aplicados, para decirlo en «Limpiar filtros». */
  protected readonly activos = computed(
    () => Object.values(this.listado.filtro()).filter((valor) => valor !== null && valor !== '').length,
  );

  ngOnInit(): void {
    this.listado.pedirPaginaAlServidor();
    this.tiposMineral.listarTodosLosVigentes().subscribe({ next: (lista) => this.minerales.set(lista) });
  }

  protected filtrar(cambios: Partial<FiltroListado>): void {
    this.listado.filtrar(cambios);
  }

  protected filtrarPorTexto(evento: Event): void {
    this.filtrar({ q: (evento.target as HTMLInputElement).value.trim() });
  }

  protected limpiar(): void {
    this.filtrar({ ...FILTRO_INICIAL });
  }

  /** Descarga el conjunto completo con el nombre que pone el servidor (CA13). */
  protected exportar(): void {
    this.exportando.set(true);
    this.api
      .exportarIngresosEnCsv(this.listado.filtro())
      .pipe(finalize(() => this.exportando.set(false)))
      .subscribe({
        next: (archivo) => this.descarga.guardarEnElEquipo(archivo),
        // «No hay ingresos para exportar» llega dentro de un Blob y el interceptor lo traduce (CA14).
        error: (error: unknown) => this.notificacion.mostrarRechazo(error),
      });
  }

  /** La palabra que va junto a la cifra en negrita: 1 → 'ingreso'; 5 → 'ingresos'. */
  protected elegirPalabraIngreso(cantidad: number): string {
    return elegirPalabraSegunCantidad(cantidad, 'ingreso', 'ingresos');
  }
}
