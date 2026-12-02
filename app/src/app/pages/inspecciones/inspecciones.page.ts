import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonButton, IonButtons, IonCard, IonCardContent, IonChip, IonContent, IonFab, IonFabButton, IonHeader,
  IonIcon, IonLabel, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment, IonSegmentButton,
  IonSkeletonText, IonThumbnail, IonTitle, IonToolbar, RefresherCustomEvent, ViewWillEnter,
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { InspeccionesService } from '../../core/services/inspecciones.service';
import { PerfilService } from '../../core/services/perfil.service';
import { UiService } from '../../core/services/ui.service';
import { FechaPipe } from '../../core/fecha.pipe';
import {
  COLOR_SEVERIDAD, ETIQUETA_ESTADO, ETIQUETA_SEVERIDAD, Estado, Inspeccion, mensajeDeError,
} from '../../core/models';

type Filtro = 'TODAS' | Estado;

@Component({
  selector: 'app-inspecciones',
  templateUrl: './inspecciones.page.html',
  styleUrls: ['./inspecciones.page.scss'],
  imports: [
    RouterLink, FechaPipe, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
    IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSearchbar, IonCard,
    IonCardContent, IonChip, IonThumbnail, IonSkeletonText, IonFab, IonFabButton,
  ],
})
export class InspeccionesPage implements ViewWillEnter {
  private service = inject(InspeccionesService);
  private perfilService = inject(PerfilService);
  private ui = inject(UiService);
  readonly auth = inject(AuthService);

  readonly etiquetaEstado = ETIQUETA_ESTADO;
  readonly etiquetaSeveridad = ETIQUETA_SEVERIDAD;
  readonly colorSeveridad = COLOR_SEVERIDAD;

  readonly inspecciones = signal<Inspeccion[]>([]);
  readonly cargando = signal(true);
  readonly filtro = signal<Filtro>('TODAS');
  readonly busqueda = signal('');

  /** Filtro local del searchbar por nombre del sitio o código. */
  readonly visibles = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.inspecciones();
    return this.inspecciones().filter(
      (i) => i.sitio.toLowerCase().includes(q) || i.codigo.toLowerCase().includes(q)
    );
  });

  ionViewWillEnter(): void {
    void this.cargar();
    // Refresca el nombre del inspector por si se editó el perfil.
    this.perfilService.obtener().subscribe({ error: () => undefined });
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const filtro = this.filtro();
      const datos = await firstValueFrom(this.service.listar(filtro === 'TODAS' ? undefined : filtro));
      this.inspecciones.set(datos);
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudieron cargar las inspecciones'));
    } finally {
      this.cargando.set(false);
    }
  }

  async refrescar(ev: RefresherCustomEvent): Promise<void> {
    await this.cargar();
    await ev.target.complete();
  }

  cambiarFiltro(valor: unknown): void {
    this.filtro.set((valor as Filtro) ?? 'TODAS');
    void this.cargar();
  }

  buscar(valor: string | null | undefined): void {
    this.busqueda.set(valor ?? '');
  }

  async cerrarSesion(): Promise<void> {
    if (await this.ui.confirmar('Cerrar sesión', '¿Deseas salir de tu cuenta?', 'Salir')) {
      await this.auth.cerrarSesion();
    }
  }
}
