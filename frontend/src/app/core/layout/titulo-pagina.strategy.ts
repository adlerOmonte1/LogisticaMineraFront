import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const NOMBRE_SISTEMA = 'Control de ingreso de mineral';

/** Título de la pestaña del navegador: «Pantalla · Control de ingreso de mineral». */
@Injectable({ providedIn: 'root' })
export class TituloPaginaStrategy extends TitleStrategy {
  private readonly tituloDelDocumento = inject(Title);

  /** Angular lo llama al terminar cada navegación, con el `title` de la ruta: 'Calendario'. */
  override updateTitle(estado: RouterStateSnapshot): void {
    const tituloDeLaPantalla = this.buildTitle(estado);
    if (tituloDeLaPantalla === undefined || tituloDeLaPantalla === '') {
      this.tituloDelDocumento.setTitle(NOMBRE_SISTEMA);
      return;
    }
    this.tituloDelDocumento.setTitle(`${tituloDeLaPantalla} · ${NOMBRE_SISTEMA}`);
  }
}
