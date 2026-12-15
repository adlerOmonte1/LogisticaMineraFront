import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, catchError, finalize, interval, map, of, shareReplay, switchMap, tap } from 'rxjs';

import { ActividadUsuarioService } from './actividad-usuario.service';
import { debeRenovar } from './politica-renovacion';
import { RELOJ } from './reloj';
import { SesionApiService } from './sesion-api.service';
import { SesionService } from './sesion.service';

/** Cada cuánto se revisa si hay que renovar, aunque el usuario no haga peticiones: 1 minuto. */
const INTERVALO_DE_VIGILANCIA_MS = 60 * 1000;

/**
 * Mantiene vivo el `access` mientras el usuario trabaja. Si varias peticiones lo necesitan a
 * la vez, comparten una sola renovación (D-F20).
 */
@Injectable({ providedIn: 'root' })
export class RenovacionSesionService {
  private readonly sesion = inject(SesionService);
  private readonly sesionApi = inject(SesionApiService);
  private readonly actividad = inject(ActividadUsuarioService);
  private readonly reloj = inject(RELOJ);
  private readonly destroyRef = inject(DestroyRef);

  /** La renovación que está en camino, para que las demás peticiones esperen esa misma. */
  private renovacionEnCurso: Observable<void> | null = null;

  /**
   * Renueva si corresponde y termina sin valor. Nunca falla: si la renovación no se logra, la
   * petición sigue con el token actual y el servidor decide.
   */
  renovarSiCorresponde(): Observable<void> {
    const refresh = this.sesion.refresh;
    if (refresh === null) {
      return of(undefined);
    }
    const corresponde = debeRenovar({
      ahora: this.reloj(),
      vencimientoAccess: this.sesion.vencimientoDelAccessEnMs,
      ultimaActividad: this.actividad.ultimaActividad,
    });
    if (!corresponde) {
      return of(undefined);
    }
    if (this.renovacionEnCurso === null) {
      this.renovacionEnCurso = this.pedirAccessRenovadoAlServidor(refresh);
    }
    return this.renovacionEnCurso;
  }

  /**
   * Revisa cada minuto: un usuario que llena un formulario largo sin hacer peticiones también
   * está trabajando, y su sesión no debe vencer a mitad del formulario.
   */
  vigilarCadaMinuto(): void {
    interval(INTERVALO_DE_VIGILANCIA_MS)
      .pipe(
        switchMap(() => this.renovarSiCorresponde()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  /**
   * Una sola renovación para todos: `shareReplay(1)` hace que las peticiones que llegan mientras
   * está en camino reciban la misma respuesta, sin otro pedido al servidor. Al terminar, bien o
   * mal, se olvida (`finalize`), así la próxima vez que haga falta sale una nueva.
   */
  private pedirAccessRenovadoAlServidor(refresh: string): Observable<void> {
    return this.sesionApi.obtenerAccessRenovado(refresh).pipe(
      tap((access) => this.sesion.reemplazarAccess(access)),
      map(() => undefined),
      catchError(() => of(undefined)),
      finalize(() => (this.renovacionEnCurso = null)),
      shareReplay(1),
    );
  }
}
