import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { SiPuedeDirective } from '@core/autorizacion/si-puede.directive';
import { TiposMineralApiService } from '@core/catalogo/tipos-mineral-api.service';
import { ESTADOS_LOTE, EstadoLote, FiltroLotes, LoteFila, RutaCatalogo } from '@models/lote.model';
import { TipoMineral } from '@models/tipo-mineral.model';
import { BarraFiltrosComponent } from '@shared/components/barra-filtros/barra-filtros.component';
import {
  ControlSegmentadoComponent,
  OpcionSegmento,
} from '@shared/components/control-segmentado/control-segmentado.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { MarcoListadoComponent } from '@shared/components/marco-listado/marco-listado.component';
import { crearListadoPaginado } from '@shared/listados/listado-paginado';
import { CatalogoRecorridoApiService } from '../../data-access/catalogo-recorrido-api.service';
import { LotesApiService } from '../../data-access/lotes-api.service';
import { TablaLotesComponent } from '../../ui/tabla-lotes/tabla-lotes.component';

const ETIQUETA_PLURAL: Readonly<Record<EstadoLote, string>> = {
  ABIERTO: 'Abiertos',
  EN_RECORRIDO: 'En recorrido',
  CERRADO: 'Cerrados',
};

/**
 * Lotes de proceso como en la maqueta, con la barra de filtros común a todo el sistema: el
 * estado en un control segmentado, y el mineral y las fechas en la cuadrícula (HU-M06-01). Los tres roles los consultan; abrir un lote
 * es de gestión. Un rango de fechas inverso lo rechaza el servidor con su mensaje.
 */
@Component({
  selector: 'app-lotes',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    SiPuedeDirective,
    BarraFiltrosComponent,
    ControlSegmentadoComponent,
    EncabezadoPaginaComponent,
    MarcoListadoComponent,
    TablaLotesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lotes.page.html',
})
export class LotesPage implements OnInit {
  private readonly api = inject(LotesApiService);
  private readonly tiposMineral = inject(TiposMineralApiService);
  private readonly catalogo = inject(CatalogoRecorridoApiService);

  protected readonly opcionesEstado: readonly OpcionSegmento<EstadoLote | null>[] = [
    { valor: null, texto: 'Todos' },
    ...ESTADOS_LOTE.map((estado) => ({ valor: estado, texto: ETIQUETA_PLURAL[estado] })),
  ];
  protected readonly minerales = signal<TipoMineral[]>([]);
  protected readonly rutas = signal<RutaCatalogo[]>([]);

  protected readonly listado = crearListadoPaginado<LoteFila, FiltroLotes>(
    (filtro, pagina) => this.api.listar(filtro, pagina),
    { estado: null, tipo_mineral: null, desde: '', hasta: '' },
  );

  protected readonly activos = computed(
    () => Object.values(this.listado.filtro()).filter((valor) => valor !== null && valor !== '').length,
  );

  ngOnInit(): void {
    this.listado.pedirPaginaAlServidor();
    this.tiposMineral.listarTodosLosVigentes().subscribe({ next: (lista) => this.minerales.set(lista) });
    this.catalogo.catalogo().subscribe({ next: (catalogo) => this.rutas.set(catalogo.rutas) });
  }

  protected filtrarPorEstado(estado: EstadoLote | null): void {
    this.listado.filtrar({ estado });
  }

  protected filtrarPorMineral(tipo: number | null): void {
    this.listado.filtrar({ tipo_mineral: tipo });
  }

  protected limpiar(): void {
    this.listado.filtrar({ estado: null, tipo_mineral: null, desde: '', hasta: '' });
  }

  protected filtrarPorFechas(cambios: Partial<Pick<FiltroLotes, 'desde' | 'hasta'>>): void {
    this.listado.filtrar(cambios);
  }
}
