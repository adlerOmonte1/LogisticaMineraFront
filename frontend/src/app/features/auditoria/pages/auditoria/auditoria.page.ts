import { ChangeDetectionStrategy, Component, OnChanges, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { DialogosService } from '@core/dialogos/dialogos.service';
import {
  ACCIONES_EVENTO,
  AccionEvento,
  ETIQUETA_ACCION,
  Evento,
  FiltroAuditoria,
} from '@models/evento.model';
import { BarraFiltrosComponent } from '@shared/components/barra-filtros/barra-filtros.component';
import { MarcoListadoComponent } from '@shared/components/marco-listado/marco-listado.component';
import { crearListadoPaginado } from '@shared/listados/listado-paginado';
import { AuditoriaApiService } from '../../data-access/auditoria-api.service';
import { DialogoEventoComponent } from '../../ui/dialogo-evento/dialogo-evento.component';
import { TablaEventosComponent } from '../../ui/tabla-eventos/tabla-eventos.component';

/** Sin filtros: todos los eventos. */
const FILTRO_VACIO: FiltroAuditoria = { usuario: '', accion: null, texto: '' };

/** Lo que se muestra si el servidor no manda su propio mensaje para una lista vacía. */
const MENSAJE_SIN_RESULTADOS = 'Sin resultados';

/**
 * Auditoría del sistema, solo del Administrador (HU-M09-03): del evento más reciente al más
 * antiguo, con filtros de usuario, acción y texto que se combinan, en la barra de filtros de la
 * maqueta. Cada filtro se aplica al cambiarlo. El detalle de un evento (antes, después, motivo) se
 * abre en un diálogo. `texto` llega de la URL cuando se entra desde el historial de un ingreso
 * (`?texto=ING-2027-00001`).
 */
@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [FormsModule, MatIconModule, BarraFiltrosComponent, MarcoListadoComponent, TablaEventosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auditoria.page.html',
})
export class AuditoriaPage implements OnChanges {
  private readonly auditoriaApi = inject(AuditoriaApiService);
  private readonly dialogos = inject(DialogosService);

  /** `?texto=ING-2027-00001` de la URL. No se renombra: Angular lo une por el nombre del parámetro. */
  readonly texto = input<string | undefined>();

  // 1. Datos que muestra la pantalla
  protected readonly accionesDelFiltro = ACCIONES_EVENTO;
  protected readonly etiquetaDeLaAccion = ETIQUETA_ACCION; // 'MODIFICAR' → 'Modificar'

  /** Los eventos de la página actual con el filtro actual; un pedido nuevo cancela el anterior. */
  protected readonly eventos = crearListadoPaginado<Evento, FiltroAuditoria>(
    (filtro, pagina) => this.auditoriaApi.listarEventosDeAuditoria(filtro, pagina),
    FILTRO_VACIO,
  );

  // 2. Valores calculados: se vuelven a calcular solos cuando llega otra página o cambia el filtro
  /** Sin resultados se muestra el `mensaje` que manda el servidor (HU-M09-03 CA04). */
  protected readonly mensajeSinResultados = computed(() => {
    const paginaRecibida = this.eventos.paginaRecibida();
    if (paginaRecibida === null) {
      return MENSAJE_SIN_RESULTADOS;
    }
    const mensajeDelServidor = paginaRecibida.mensaje; // 'No hay eventos con estos filtros', o nada
    if (mensajeDelServidor === undefined || mensajeDelServidor === null) {
      return MENSAJE_SIN_RESULTADOS;
    }
    return mensajeDelServidor;
  });

  /** Cuántos filtros hay aplicados, para decirlo en «Limpiar filtros»: usuario y acción → 2. */
  protected readonly filtrosActivos = computed(() => contarFiltrosActivos(this.eventos.filtro()));

  // 3. Al abrir la pantalla y cada vez que la URL trae otro texto
  /** Primera consulta, y otra cuando cambia `?texto=` con la pantalla abierta. */
  ngOnChanges(): void {
    const textoDeLaUrl = this.texto() ?? ''; // sin `?texto=` → ''
    this.eventos.filtrar({ texto: textoDeLaUrl.trim() });
  }

  // 4. Acciones del usuario, en el orden en que aparecen en pantalla
  protected limpiarFiltros(): void {
    this.eventos.filtrar({ ...FILTRO_VACIO });
  }

  /** Al terminar de escribir (Enter o salir del campo): `'  admin.prueba '` → `'admin.prueba'`. */
  protected filtrarPorUsuario(cambio: Event): void {
    this.eventos.filtrar({ usuario: leerTextoEscrito(cambio) });
  }

  protected filtrarPorAccion(accion: AccionEvento | null): void {
    this.eventos.filtrar({ accion });
  }

  protected filtrarPorTexto(cambio: Event): void {
    this.eventos.filtrar({ texto: leerTextoEscrito(cambio) });
  }

  protected mostrarPagina(numero: number): void {
    this.eventos.irAPagina(numero);
  }

  protected abrirDetalleDelEvento(evento: Evento): void {
    this.dialogos
      .abrirDialogo<DialogoEventoComponent, Evento, void>(DialogoEventoComponent, evento)
      .subscribe();
  }
}

/**
 * Cuántos filtros tienen un valor. Ejemplo: `{ usuario: 'adm', accion: null, texto: 'V2K-841' }`
 * → 2, porque la acción vacía no cuenta.
 */
export function contarFiltrosActivos(filtro: FiltroAuditoria): number {
  let activos = 0;
  if (filtro.usuario !== '') {
    activos = activos + 1;
  }
  if (filtro.accion !== null) {
    activos = activos + 1;
  }
  if (filtro.texto !== '') {
    activos = activos + 1;
  }
  return activos;
}

/** El texto de un campo al cambiar, sin espacios sobrantes: `'  V2K-841 '` → `'V2K-841'`. */
function leerTextoEscrito(cambio: Event): string {
  const campo = cambio.target as HTMLInputElement;
  return campo.value.trim();
}
