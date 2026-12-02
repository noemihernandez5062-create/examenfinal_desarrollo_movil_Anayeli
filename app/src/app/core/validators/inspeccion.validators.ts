import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { hoyISO } from '../models';

/** Validador de control: la fecha no puede ser futura. */
export const fechaNoFuturaValidator: ValidatorFn = (control: AbstractControl<string | null>): ValidationErrors | null => {
  const valor = control.value;
  if (!valor) return null; // de lo vacío se encarga Validators.required
  return valor.slice(0, 10) > hoyISO() ? { fechaFutura: true } : null;
};

/**
 * Validador de grupo: si se requiere seguimiento, la fecha de seguimiento
 * debe ser posterior a la fecha de inspección.
 */
export const seguimientoPosteriorValidator: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const requiere = grupo.get('requiereSeguimiento')?.value as boolean;
  const fecha = grupo.get('fecha')?.value as string | null;
  const seguimiento = grupo.get('fechaSeguimiento')?.value as string | null;

  if (!requiere || !fecha || !seguimiento) return null;
  return seguimiento.slice(0, 10) > fecha.slice(0, 10) ? null : { seguimientoNoPosterior: true };
};

/** Validador de control para el arreglo de fotos: entre `min` y `max` elementos. */
export function cantidadFotosValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl<unknown[]>): ValidationErrors | null => {
    const n = control.value?.length ?? 0;
    if (n < min) return { fotosMinimo: { requeridas: min, actuales: n } };
    if (n > max) return { fotosMaximo: { maximo: max, actuales: n } };
    return null;
  };
}
