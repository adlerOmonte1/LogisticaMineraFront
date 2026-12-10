import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * Título de la pantalla con su descripción y, a la derecha, sus acciones (`ng-content`). Con
 * `volver`, encima del título el enlace a la pantalla de origen, como en la maqueta.
 */
@Component({
  selector: 'app-encabezado-pagina',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (volver(); as enlace) {
      <a class="volver" [routerLink]="enlace" data-prueba="volver">
        <mat-icon aria-hidden="true">chevron_left</mat-icon>
        {{ textoVolver() }}
      </a>
    }
    <header class="encabezado">
      <div class="encabezado__textos">
        <h1 class="encabezado__titulo">{{ titulo() }}</h1>
        @if (subtitulo()) {
          <p class="encabezado__subtitulo">{{ subtitulo() }}</p>
        }
      </div>
      <div class="encabezado__acciones"><ng-content /></div>
    </header>
  `,
  styles: `
    .volver {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-bottom: 6px;
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
    }
    .volver:hover {
      text-decoration: underline;
    }
    .volver mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .encabezado {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px 24px;
      margin-bottom: 20px;
    }
    .encabezado__titulo {
      margin: 0;
      font-size: 1.6rem;
      font-weight: 700;
      color: var(--label);
    }
    .encabezado__subtitulo {
      margin: 4px 0 0;
      color: var(--label-2);
    }
    .encabezado__acciones {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  `,
})
export class EncabezadoPaginaComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string | null>(null);
  /** Ruta de la pantalla de origen; sin ella no hay enlace. */
  readonly volver = input<string | null>(null);
  readonly textoVolver = input('Volver');
}
