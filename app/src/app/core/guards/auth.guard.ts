import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

/** Protege las rutas internas: si no hay una sesión válida redirige al login. */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.iniciar();
  return auth.sesionValida() ? true : router.createUrlTree(['/login']);
};

/** Evita mostrar el login si ya hay una sesión activa. */
export const invitadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.iniciar();
  return auth.sesionValida() ? router.createUrlTree(['/inspecciones']) : true;
};
