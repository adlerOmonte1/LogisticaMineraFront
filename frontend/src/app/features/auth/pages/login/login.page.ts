import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';

import { DialogosService } from '@core/dialogos/dialogos.service';
import { AutenticacionService } from '@core/sesion/autenticacion.service';
import { AvisoErrorComponent } from '@shared/components/aviso-error/aviso-error.component';
import { EnvioFormulario } from '@shared/formularios/envio-formulario';
import { ErrorCampoPipe } from '@shared/pipes/error-campo.pipe';
import { DialogoOlvidoClaveComponent } from '../../ui/dialogo-olvido-clave.component';

/**
 * Inicio de sesión (HU-M01-01). Un rechazo de credenciales no marca un campo concreto: el
 * mensaje va sobre el formulario, sin revelar cuál falló (RNF-M01-02).
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    AvisoErrorComponent,
    ErrorCampoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly autenticacion = inject(AutenticacionService);
  private readonly router = inject(Router);
  private readonly dialogos = inject(DialogosService);

  // 1. Datos que muestra la pantalla
  protected readonly envio = new EnvioFormulario();
  protected readonly motivoCierre = this.autenticacion.motivoCierre;
  protected readonly claveVisible = signal(false);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  // 2. Valores calculados
  /** Con la clave visible, el tipo es text. */
  protected readonly tipoDeClave = computed(() => (this.claveVisible() ? 'text' : 'password'));
  /** Con la clave oculta, el botón dice «Mostrar contraseña». */
  protected readonly etiquetaVisibilidad = computed(() =>
    this.claveVisible() ? 'Ocultar contraseña' : 'Mostrar contraseña',
  );
  /** Con la clave visible, se muestra visibility_off. */
  protected readonly iconoVisibilidad = computed(() =>
    this.claveVisible() ? 'visibility_off' : 'visibility',
  );

  // 4. Acciones del usuario
  /** Por ejemplo, inicia sesión con las credenciales de jcondor. */
  enviarInicioDeSesionAlServidor(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.autenticacion.descartarMotivoDeCierre();
    this.envio.ejecutar(this.autenticacion.iniciarSesion(this.formulario.getRawValue()), (usuario) => {
      void this.router.navigateByUrl(this.autenticacion.elegirRutaDeEntradaDelUsuario(usuario));
    });
  }

  /** Si el campo está oculto, lo vuelve visible. */
  alternarVisibilidadDeLaClave(): void {
    this.claveVisible.update((visible) => !visible);
  }

  /** Muestra la indicación de pedir al Administrador una clave temporal. */
  abrirDialogoDeOlvidoDeClave(): void {
    this.dialogos.abrirDialogo(DialogoOlvidoClaveComponent, null).subscribe();
  }
}
