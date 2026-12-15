import { TestBed } from '@angular/core/testing';

import { ConectividadService } from './conectividad.service';

describe('ConectividadService', () => {
  it('sigue los eventos online y offline del navegador', () => {
    const conectividad = TestBed.inject(ConectividadService);

    window.dispatchEvent(new Event('offline'));
    const sinRed = conectividad.enLinea();
    window.dispatchEvent(new Event('online'));
    const conRed = conectividad.enLinea();

    expect(sinRed).toBeFalse();
    expect(conRed).toBeTrue();
  });
});
