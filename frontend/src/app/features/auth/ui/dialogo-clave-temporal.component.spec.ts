import { Clipboard } from '@angular/cdk/clipboard';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DialogoClaveTemporalComponent } from './dialogo-clave-temporal.component';

describe('DialogoClaveTemporalComponent', () => {
  function prepararCopia(portapapelesConfirmo: boolean) {
    const copiar = jasmine.createSpy('copy').and.returnValue(portapapelesConfirmo);
    const temporal = { username: 'ejemplo', clave_temporal: 'temporal-de-prueba' };
    TestBed.configureTestingModule({
      imports: [DialogoClaveTemporalComponent],
      providers: [
        { provide: Clipboard, useValue: { copy: copiar } },
        { provide: MAT_DIALOG_DATA, useValue: temporal },
        { provide: MatDialogRef, useValue: { id: 'prueba', close: jasmine.createSpy('close') } },
      ],
    });
    const fixture = TestBed.createComponent(DialogoClaveTemporalComponent);
    fixture.detectChanges();
    const elemento: HTMLElement = fixture.nativeElement;
    const boton = elemento.querySelector('button');
    return { fixture, boton, copiar, temporal };
  }

  it('muestra Copiar si el portapapeles no confirma la copia', () => {
    const { fixture, boton, copiar, temporal } = prepararCopia(false);

    boton?.click();
    fixture.detectChanges();

    expect(copiar).toHaveBeenCalledWith(temporal.clave_temporal);
    expect(boton?.textContent).toContain('Copiar');
  });

  it('muestra Copiada cuando el portapapeles confirma la copia', () => {
    const { fixture, boton, copiar, temporal } = prepararCopia(true);

    boton?.click();
    fixture.detectChanges();

    expect(copiar).toHaveBeenCalledWith(temporal.clave_temporal);
    expect(boton?.textContent).toContain('Copiada');
  });
});
