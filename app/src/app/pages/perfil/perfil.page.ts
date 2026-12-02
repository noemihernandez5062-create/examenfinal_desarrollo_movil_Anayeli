import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem, IonList,
  IonNote, IonTitle, IonToolbar, ViewWillEnter,
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { PerfilService } from '../../core/services/perfil.service';
import { UiService } from '../../core/services/ui.service';
import { PerfilEditable, mensajeDeError } from '../../core/models';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  imports: [
    FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonContent,
    IonList, IonItem, IonInput, IonIcon, IonNote,
  ],
})
export class PerfilPage implements ViewWillEnter {
  private perfilService = inject(PerfilService);
  private ui = inject(UiService);
  readonly auth = inject(AuthService);

  perfil: PerfilEditable = { nombreCompleto: '', telefono: '', cargo: '', zonaAsignada: '' };
  readonly email = signal('');
  readonly cargado = signal(false);

  ionViewWillEnter(): void {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      const u = await this.ui.conCarga('Cargando perfil...', () => firstValueFrom(this.perfilService.obtener()));
      this.perfil = {
        nombreCompleto: u.nombreCompleto, telefono: u.telefono, cargo: u.cargo, zonaAsignada: u.zonaAsignada,
      };
      this.email.set(u.email);
      this.cargado.set(true);
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo cargar el perfil'));
    }
  }

  async guardar(form: NgForm): Promise<void> {
    if (form.invalid) return;
    try {
      await this.ui.conCarga('Guardando cambios...', () => firstValueFrom(this.perfilService.actualizar(this.perfil)));
      form.form.markAsPristine();
      await this.ui.exito('Perfil actualizado correctamente');
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo actualizar el perfil'));
    }
  }

  async cerrarSesion(): Promise<void> {
    if (await this.ui.confirmar('Cerrar sesión', '¿Deseas salir de tu cuenta?', 'Salir')) {
      await this.auth.cerrarSesion();
    }
  }
}
