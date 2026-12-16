import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '@core/http/api-url.token';
import { ArchivoDescargado, DescargaService } from '@core/http/descarga.service';
import { crearParametros } from '@core/http/parametros-http';
import { Consolidado, Periodo } from '@models/consolidacion.model';

/**
 * Consolidación de la producción (M08; docs/contrato-api.md §7), de gestión. La pantalla y el
 * archivo salen del mismo cálculo del servidor (RN-M08-05): el cliente no suma nada.
 */
@Injectable({ providedIn: 'root' })
export class ConsolidacionApiService {
  private readonly http = inject(HttpClient);
  private readonly descarga = inject(DescargaService);
  private readonly direccionDeLaConsolidacion = `${inject(API_URL)}/consolidacion/mensual/`;

  /**
   * El total del mes por tipo de mineral (HU-M08-01).
   * `{ anio: 2026, mes: 11 }` → `GET consolidacion/mensual/?anio=2026&mes=11`.
   */
  obtenerConsolidadoDelMes({ anio, mes }: Periodo): Observable<Consolidado> {
    return this.http.get<Consolidado>(this.direccionDeLaConsolidacion, {
      params: crearParametros({ anio, mes }),
    });
  }

  /**
   * El mismo total en un XLSX, con el nombre que pone el servidor (HU-M08-02): por ejemplo
   * `consolidado_2026_11.xlsx`. Un mes vacío vuelve como error dentro del Blob.
   */
  exportarConsolidadoEnXlsx({ anio, mes }: Periodo): Observable<ArchivoDescargado> {
    const direccionDelArchivo = `${this.direccionDeLaConsolidacion}exportar/`;
    return this.descarga.obtenerArchivo(direccionDelArchivo, crearParametros({ anio, mes }));
  }
}
