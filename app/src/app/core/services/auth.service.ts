import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { Observable, from, switchMap, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginRespuesta, NuevoInspector, Usuario } from '../models';

const TOKEN_KEY = 'inspecta_token';
const USUARIO_KEY = 'inspecta_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly _token = signal<string | null>(null);
  private readonly _usuario = signal<Usuario | null>(null);
  private carga?: Promise<void>;

  readonly token = this._token.asReadonly();
  readonly usuario = this._usuario.asReadonly();
  /** Texto para la barra superior: nombre del inspector y últimos 4 dígitos del carné. */
  readonly identidad = computed(() => {
    const u = this._usuario();
    return u ? `${u.nombreCompleto} · ${u.carne}` : '';
  });

  /** Carga una sola vez la sesión guardada en Capacitor Preferences. */
  iniciar(): Promise<void> {
    this.carga ??= (async () => {
      const [{ value: token }, { value: usuario }] = await Promise.all([
        Preferences.get({ key: TOKEN_KEY }),
        Preferences.get({ key: USUARIO_KEY }),
      ]);
      this._token.set(token);
      this._usuario.set(usuario ? (JSON.parse(usuario) as Usuario) : null);
    })();
    return this.carga;
  }

  /** La sesión es válida si hay token y no ha expirado. */
  sesionValida(): boolean {
    const token = this._token();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp !== 'number' || payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  login(email: string, password: string): Observable<Usuario> {
    return this.http
      .post<LoginRespuesta>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        switchMap((resp) =>
          from(this.guardarSesion(resp.token, resp.usuario)).pipe(map(() => resp.usuario))
        )
      );
  }

  /** Crea un inspector nuevo y deja su sesión iniciada. */
  registro(datos: NuevoInspector): Observable<Usuario> {
    return this.http
      .post<LoginRespuesta>(`${environment.apiUrl}/auth/registro`, datos)
      .pipe(
        switchMap((resp) =>
          from(this.guardarSesion(resp.token, resp.usuario)).pipe(map(() => resp.usuario))
        )
      );
  }

  async actualizarUsuario(usuario: Usuario): Promise<void> {
    this._usuario.set(usuario);
    await Preferences.set({ key: USUARIO_KEY, value: JSON.stringify(usuario) });
  }

  /** Elimina el token almacenado y regresa al login. */
  async cerrarSesion(): Promise<void> {
    await Promise.all([Preferences.remove({ key: TOKEN_KEY }), Preferences.remove({ key: USUARIO_KEY })]);
    this._token.set(null);
    this._usuario.set(null);
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private async guardarSesion(token: string, usuario: Usuario): Promise<void> {
    await Preferences.set({ key: TOKEN_KEY, value: token });
    this._token.set(token);
    await this.actualizarUsuario(usuario);
  }
}
