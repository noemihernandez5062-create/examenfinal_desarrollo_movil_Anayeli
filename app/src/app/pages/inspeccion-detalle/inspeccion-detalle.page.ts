import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonChip, IonCol, IonContent, IonGrid,
  IonHeader, IonIcon, IonItem, IonLabel, IonList, IonModal, IonRow, IonSpinner, IonTitle, IonToolbar,
  NavController, ViewWillEnter,
} from '@ionic/angular';

import { InspeccionesService } from '../../core/services/inspecciones.service';
import { UiService } from '../../core/services/ui.service';
import { FechaPipe } from '../../core/fecha.pipe';
import {
  COLOR_SEVERIDAD, ETIQUETA_ESTADO, ETIQUETA_SEVERIDAD, FotoRemota, Inspeccion, mensajeDeError,
} from '../../core/models';

@Component({
  selector: 'app-inspeccion-detalle',
  templateUrl: './inspeccion-detalle.page.html',
  styleUrls: ['./inspeccion-detalle.page.scss'],
  imports: [
    FechaPipe, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent,
    IonCard, IonCardContent, IonChip, IonLabel, IonList, IonItem, IonGrid, IonRow, IonCol, IonModal, IonSpinner,
  ],
})
export class InspeccionDetallePage implements ViewWillEnter {
  private route = inject(ActivatedRoute);
  private service = inject(InspeccionesService);
  private ui = inject(UiService);
  private nav = inject(NavController);

  readonly etiquetaEstado = ETIQUETA_ESTADO;
  readonly etiquetaSeveridad = ETIQUETA_SEVERIDAD;
  readonly colorSeveridad = COLOR_SEVERIDAD;

  readonly inspeccion = signal<Inspeccion | null>(null);
  readonly cargando = signal(true);
  readonly fotoAmpliada = signal<FotoRemota | null>(null);

  ionViewWillEnter(): void {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.cargando.set(true);

    if (!Number.isInteger(id) || id <= 0) {
      await this.noEncontrada();
      return;
    }

    try {
      this.inspeccion.set(await firstValueFrom(this.service.obtener(id)));
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 404 || status === 403) {
        await this.noEncontrada();
      } else {
        await this.ui.error(mensajeDeError(err, 'No se pudo cargar la inspección'));
      }
    } finally {
      this.cargando.set(false);
    }
  }

  /** El id no existe (o no pertenece al usuario): avisar y regresar al listado. */
  private async noEncontrada(): Promise<void> {
    await this.ui.error('La inspección solicitada no existe');
    await this.nav.navigateRoot('/inspecciones');
  }

  ampliar(foto: FotoRemota): void {
    this.fotoAmpliada.set(foto);
  }

  cerrarFoto(): void {
    this.fotoAmpliada.set(null);
  }

  async eliminar(): Promise<void> {
    const insp = this.inspeccion();
    if (!insp) return;

    const confirmado = await this.ui.confirmar(
      'Eliminar inspección',
      `¿Seguro que deseas eliminar la inspección ${insp.codigo}? Esta acción no se puede deshacer.`,
      'Eliminar'
    );
    if (!confirmado) return;

    try {
      await this.ui.conCarga('Eliminando...', () => firstValueFrom(this.service.eliminar(insp.id)));
      await this.ui.exito(`Inspección ${insp.codigo} eliminada`);
      await this.nav.navigateBack('/inspecciones');
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo eliminar la inspección'));
    }
  }
}
