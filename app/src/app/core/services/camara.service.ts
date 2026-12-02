import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera, MediaTypeSelection } from '@capacitor/camera';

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
      const resultado = await Camera.takePhoto({ ...OPTIMIZACION, saveToGallery: false });
      if (!resultado.webPath) throw new Error('La cámara no devolvió la imagen');
      return { webPath: resultado.webPath, formato: resultado.metadata?.format ?? 'jpeg' };
    } catch (e) {
      throw this.traducirError(e);
    }
  }

  /**
   * Permite elegir una o varias imágenes de la galería (selector de fotos de Android,
   * también de @capacitor/camera). Se aplica la misma reducción de calidad y tamaño.
   */
  async elegirDeGaleria(limite: number): Promise<FotoCapturada[]> {
    try {
      const { results } = await Camera.chooseFromGallery({
        ...OPTIMIZACION,
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: limite > 1,
        limit: limite,
      });
      return results
        .filter((r) => !!r.webPath)
        .slice(0, limite)
        .map((r) => ({ webPath: r.webPath!, formato: r.metadata?.format ?? 'jpeg' }));
    } catch (e) {
      throw this.traducirError(e);
    }
  }

  private traducirError(e: unknown): Error {
    const mensaje = String((e as Error)?.message ?? e).toLowerCase();
    if (mensaje.includes('cancel')) return new CapturaCanceladaError();
    if (mensaje.includes('permission') || mensaje.includes('denied')) return new PermisoCamaraDenegadoError();
    return e instanceof Error ? e : new Error(String(e));
  }
}

/** Reducción de calidad y dimensiones para optimizar el envío al backend. */
const OPTIMIZACION = {
  quality: 60,
  targetWidth: 1024,
  targetHeight: 1024,
  correctOrientation: true,
};
