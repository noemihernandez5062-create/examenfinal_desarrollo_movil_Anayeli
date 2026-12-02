import { Injectable, inject } from '@angular/core';
import { AlertController, LoadingController, ToastController } from '@ionic/angular';

/** Atajos para ion-loading, ion-toast e ion-alert. */
@Injectable({ providedIn: 'root' })
export class UiService {
  private loadingCtrl = inject(LoadingController);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);

  /** Muestra un ion-loading mientras se ejecuta la tarea. */
  async conCarga<T>(mensaje: string, tarea: () => Promise<T>): Promise<T> {
    const loading = await this.loadingCtrl.create({ message: mensaje, spinner: 'crescent' });
    await loading.present();
    try {
      return await tarea();
    } finally {
      await loading.dismiss();
    }
  }

  async exito(mensaje: string, duracion = 2500): Promise<void> {
    const toast = await this.toastCtrl.create({
      message: mensaje, duration: duracion, color: 'success', position: 'bottom', icon: 'checkmark-circle',
    });
    await toast.present();
  }

  async error(mensaje: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message: mensaje, duration: 3500, color: 'danger', position: 'bottom', icon: 'alert-circle',
    });
    await toast.present();
  }

  /** ion-alert de confirmación; resuelve true si el usuario acepta. */
  async confirmar(titulo: string, mensaje: string, textoAceptar = 'Aceptar'): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header: titulo,
      message: mensaje,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: textoAceptar, role: 'confirm', cssClass: 'alert-boton-peligro' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  async aviso(titulo: string, mensaje: string): Promise<void> {
    const alert = await this.alertCtrl.create({ header: titulo, message: mensaje, buttons: ['Entendido'] });
    await alert.present();
    await alert.onDidDismiss();
  }
}
