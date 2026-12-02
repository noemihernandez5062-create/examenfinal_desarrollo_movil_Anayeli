import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonButton, IonCard, IonCardContent, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonText,
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { mensajeDeError } from '../../core/models';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [FormsModule, RouterLink, IonContent, IonCard, IonCardContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon, IonText],
})
export class LoginPage {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);

  credenciales = { email: '', password: '' };

  async ingresar(form: NgForm): Promise<void> {
    if (form.invalid) return;
    try {
      const usuario = await this.ui.conCarga('Iniciando sesión...', () =>
        firstValueFrom(this.auth.login(this.credenciales.email.trim(), this.credenciales.password))
      );
      await this.ui.exito(`Bienvenido(a), ${usuario.nombreCompleto}`);
      form.resetForm();
      await this.router.navigateByUrl('/inspecciones', { replaceUrl: true });
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo iniciar sesión'));
    }
  }
}
