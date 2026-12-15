import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

/** Si el navegador cree tener red. Alimenta la franja de conexión del armazón. */
@Injectable({ providedIn: 'root' })
export class ConectividadService {
  private readonly ventana = inject(DOCUMENT).defaultView;
  /** Al abrir, lo que dice el navegador; si no hay ventana (pruebas sin navegador), con red. */
  private readonly hayRed = signal(this.ventana?.navigator.onLine ?? true);

  readonly enLinea = this.hayRed.asReadonly();

  constructor() {
    this.ventana?.addEventListener('online', () => this.hayRed.set(true));
    this.ventana?.addEventListener('offline', () => this.hayRed.set(false));
  }
}
