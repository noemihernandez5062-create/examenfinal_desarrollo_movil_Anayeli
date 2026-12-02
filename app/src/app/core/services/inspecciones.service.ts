import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Estado, Inspeccion, NuevaInspeccion, TipoInspeccion } from '../models';

@Injectable({ providedIn: 'root' })
export class InspeccionesService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  listar(estado?: Estado): Observable<Inspeccion[]> {
    const params = estado ? new HttpParams().set('estado', estado) : undefined;
    return this.http.get<Inspeccion[]>(`${this.api}/inspecciones`, { params });
  }

  obtener(id: number): Observable<Inspeccion> {
    return this.http.get<Inspeccion>(`${this.api}/inspecciones/${id}`);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/inspecciones/${id}`);
  }

  tipos(): Observable<TipoInspeccion[]> {
    return this.http.get<TipoInspeccion[]>(`${this.api}/tipos-inspeccion`);
  }

  /** Envía los datos y las fotografías como multipart/form-data. */
  crear(datos: NuevaInspeccion): Observable<Inspeccion> {
    return from(this.armarFormData(datos)).pipe(
      switchMap((body) => this.http.post<Inspeccion>(`${this.api}/inspecciones`, body))
    );
  }

  private async armarFormData(d: NuevaInspeccion): Promise<FormData> {
    const fd = new FormData();
    fd.append('sitio', d.sitio.trim());
    fd.append('tipoId', String(d.tipoId));
    fd.append('fecha', d.fecha.slice(0, 10));
    fd.append('estado', d.estado);
    if (d.severidad) fd.append('severidad', d.severidad);
    if (d.observaciones) fd.append('observaciones', d.observaciones.trim());
    fd.append('requiereSeguimiento', String(d.requiereSeguimiento));
    if (d.requiereSeguimiento && d.fechaSeguimiento) fd.append('fechaSeguimiento', d.fechaSeguimiento.slice(0, 10));

    // Cada foto capturada se lee como Blob desde su webPath y se adjunta como archivo.
    for (const [i, foto] of d.fotos.entries()) {
      const blob = await (await fetch(foto.webPath)).blob();
      const ext = foto.formato === 'png' ? 'png' : 'jpg';
      fd.append('fotos', blob, `foto-${i + 1}.${ext}`);
    }
    return fd;
  }
}
