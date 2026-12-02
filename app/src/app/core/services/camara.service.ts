import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';

import { FotoCapturada } from '../models';

export class PermisoCamaraDenegadoError extends Error {
  constructor() {
    super('Permiso de cámara denegado');
  }
}

export class CapturaCanceladaError extends Error {}

@Injectable({ providedIn: 'root' })
export class CamaraService {
  /** Verifica y, si hace falta, solicita el permiso de cámara. */
  async asegurarPermiso(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return; // En navegador el permiso lo gestiona el propio navegador.

    let estado = await Camera.checkPermissions();
    if (estado.camera !== 'granted' && estado.camera !== 'limited') {
      estado = await Camera.requestPermissions({ permissions: ['camera'] });
    }
    if (estado.camera !== 'granted' && estado.camera !== 'limited') {
      throw new PermisoCamaraDenegadoError();
    }
  }

  /**
   * Toma una foto con la cámara del dispositivo.
   * Se reduce la calidad y las dimensiones para optimizar el envío al backend.
   */
  async tomarFoto(): Promise<FotoCapturada> {
    await this.asegurarPermiso();
    try {
      const resultado = await Camera.takePhoto({
        quality: 60,
        targetWidth: 1024,
        targetHeight: 1024,
        correctOrientation: true,
        saveToGallery: false,
      });
      if (!resultado.webPath) throw new Error('La cámara no devolvió la imagen');
      return { webPath: resultado.webPath, formato: resultado.metadata?.format ?? 'jpeg' };
    } catch (e) {
      const mensaje = String((e as Error)?.message ?? e).toLowerCase();
      if (mensaje.includes('cancel')) throw new CapturaCanceladaError();
      if (mensaje.includes('permission') || mensaje.includes('denied')) throw new PermisoCamaraDenegadoError();
      throw e;
    }
  }
}
