import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonInputPasswordToggle,
  IonTitle, IonToolbar,
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { NuevoInspector, mensajeDeError } from '../../core/models';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  imports: [
    FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonInput,
    IonInputPasswordToggle, IonButton, IonIcon,
  ],
})
export class RegistroPage {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private router = inject(Router);

  datos: NuevoInspector = {
    nombreCompleto: '', email: '', password: '', telefono: '', cargo: '', zonaAsignada: '',
  };
  confirmacion = '';

  get contrasenasDistintas(): boolean {
    return !!this.confirmacion && this.confirmacion !== this.datos.password;
  }

  async registrar(form: NgForm): Promise<void> {
    if (form.invalid || this.contrasenasDistintas) return;
    try {
      const usuario = await this.ui.conCarga('Creando inspector...', () =>
        firstValueFrom(this.auth.registro({ ...this.datos, email: this.datos.email.trim() }))
      );
      await this.ui.exito(`Inspector ${usuario.nombreCompleto} creado correctamente`);
      form.resetForm();
      await this.router.navigateByUrl('/inspecciones', { replaceUrl: true });
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo crear el inspector'));
    }
  }
}
