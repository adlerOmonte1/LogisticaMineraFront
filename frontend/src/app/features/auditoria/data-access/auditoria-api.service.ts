import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '@core/http/api-url.token';
import { crearParametros } from '@core/http/parametros-http';
import { Evento, FiltroAuditoria } from '@models/evento.model';
import { Pagina } from '@models/pagina.model';

/**
 * Auditoría del sistema, solo del Administrador (HU-M09-03; docs/contrato-api.md §8). Solo
 * lectura: no hay operación que cree, modifique ni elimine un evento (RN-M09-02).
 */
@Injectable({ providedIn: 'root' })
export class AuditoriaApiService {
  private readonly http = inject(HttpClient);
  private readonly direccionDeLaAuditoria = `${inject(API_URL)}/auditoria/`;

  /**
   * Una página de eventos con los filtros combinados, del más reciente al más antiguo
   * (HU-M09-03 CA01 y CA02). Los filtros vacíos no se envían:
   * `({ usuario: 'adm', accion: null, texto: '' }, 2)` → `GET auditoria/?usuario=adm&page=2`.
   * Con `count` en 0, `mensaje` trae el texto del servidor (CA04).
   */
  listarEventosDeAuditoria(filtro: FiltroAuditoria, pagina = 1): Observable<Pagina<Evento>> {
    return this.http.get<Pagina<Evento>>(this.direccionDeLaAuditoria, {
      params: crearParametros({ ...filtro, page: pagina }),
    });
  }
}
