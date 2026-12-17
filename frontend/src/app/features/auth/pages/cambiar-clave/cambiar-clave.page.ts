import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { switchMap } from 'rxjs';

import { AutenticacionService } from '@core/sesion/autenticacion.service';
import { SesionService } from '@core/sesion/sesion.service';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EncabezadoPaginaComponent } from '@shared/components/encabezado-pagina/encabezado-pagina.component';
import { EnvioFormulario } from '@shared/formularios/envio-formulario';
import { ErrorCampoPipe } from '@shared/pipes/error-campo.pipe';
import { CuentaApiService } from '../../data-access/cuenta-api.service';

/**
 * Cambio de la propia contraseña (HU-M01-02 CA05 a CA07 y CA11) y cambio debeCambiarLaClaveTemporal de la
 * temporal (HU-M01-01 CA09). La longitud mínima y la coincidencia las valida el servidor con
 * sus mensajes literales: el cliente no las adelanta para no reemplazarlos.
 */
@Component({
  selector: 'app-cambiar-clave',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    AvisoErrorComponent,
    EncabezadoPaginaComponent,
    ErrorCampoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cambiar-clave.page.html',
})
export class CambiarClavePage {
  private readonly cuentaApi = inject(CuentaApiService);
  private readonly autenticacion = inject(AutenticacionService);

  // 1. Datos que muestra la pantalla
  protected readonly debeCambiarLaClaveTemporal = inject(SesionService).debeCambiarClave;
  protected readonly envio = new EnvioFormulario();
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    password_actual: ['', Validators.required],
    password_nueva: ['', Validators.required],
    password_nueva_confirmacion: ['', Validators.required],
  });

  // 2. Valores calculados
  /** Con clave temporal, el título es «Cambie su contraseña temporal». */
  protected readonly tituloDeLaPagina = computed(() =>
    this.debeCambiarLaClaveTemporal() ? 'Cambie su contraseña temporal' : 'Cambiar contraseña',
  );

  // 4. Acciones del usuario
  /** Tras cambiarla, el servidor pide iniciar sesión otra vez: se cierra con su mensaje. */
  enviarCambioDeClaveAlServidor(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const cambioDeClaveYCierreDeSesion = this.cuentaApi
      .actualizarLaPropiaClave(this.formulario.getRawValue())
      .pipe(switchMap(({ mensaje }) => this.autenticacion.cerrarSesion(mensaje)));
    this.envio.ejecutar(cambioDeClaveYCierreDeSesion, () => undefined, this.formulario);
  }
}
