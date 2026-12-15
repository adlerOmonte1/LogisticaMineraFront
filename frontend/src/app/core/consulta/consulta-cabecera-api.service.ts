import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { RespuestaAvisos, ResultadoCabecera } from '@models/consulta.model';
import { API_URL } from '../http/api-url.token';

/**
 * Lo de M07 que vive en la cabecera de toda pantalla: la búsqueda rápida y los avisos
 * (docs/contrato-api.md §6). Está en `core/` porque el armazón no puede depender de un feature
 * (D-F22), igual que los datos de referencia (D-F26).
 */
@Injectable({ providedIn: 'root' })
export class ConsultaCabeceraApiService {
  private readonly http = inject(HttpClient);
  /** '/api/v1/consulta/' */
  private readonly direccionDeLaConsulta = `${inject(API_URL)}/consulta/`;

  /**
   * Quien decide qué es el texto es el servidor (HU-M07-02 CA16 y CA17):
   * '00012' o 'ING-2027-00012' → `{ tipo: 'INGRESO', id: 12, … }`; 'ABC-123' → `{ tipo: 'PLACA', … }`.
   */
  buscarIngresoOPlacaPorTexto(texto: string): Observable<ResultadoCabecera> {
    return this.http.get<ResultadoCabecera>(`${this.direccionDeLaConsulta}cabecera/`, {
      params: new HttpParams().set('q', texto),
    });
  }

  /** Lo pendiente del rol de la sesión, calculado por el servidor al pedirlo (HU-M07-04). */
  obtenerAvisosPendientes(): Observable<RespuestaAvisos> {
    return this.http.get<RespuestaAvisos>(`${this.direccionDeLaConsulta}avisos/`);
  }
}
