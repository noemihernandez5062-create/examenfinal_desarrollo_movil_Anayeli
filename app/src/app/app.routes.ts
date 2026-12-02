import { Routes } from '@angular/router';
import { authGuard, invitadoGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'inspecciones', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/perfil/perfil.page').then((m) => m.PerfilPage),
  },
  {
    path: 'inspecciones',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspecciones/inspecciones.page').then((m) => m.InspeccionesPage),
  },
  {
    path: 'inspecciones/nueva',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspeccion-form/inspeccion-form.page').then((m) => m.InspeccionFormPage),
  },
  {
    path: 'inspecciones/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspeccion-detalle/inspeccion-detalle.page').then((m) => m.InspeccionDetallePage),
  },
  { path: '**', redirectTo: 'inspecciones' },
];
