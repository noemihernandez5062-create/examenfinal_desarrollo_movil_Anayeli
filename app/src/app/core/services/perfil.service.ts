import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PerfilEditable, Usuario } from '../models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.apiUrl}/perfil`;

  obtener(): Observable<Usuario> {
    return this.http.get<Usuario>(this.url).pipe(tap((u) => void this.auth.actualizarUsuario(u)));
  }

  actualizar(datos: PerfilEditable): Observable<Usuario> {
    return this.http.put<Usuario>(this.url, datos).pipe(tap((u) => void this.auth.actualizarUsuario(u)));
  }
}
