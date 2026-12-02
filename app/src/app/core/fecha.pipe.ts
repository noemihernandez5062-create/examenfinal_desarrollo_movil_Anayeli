import { Pipe, PipeTransform } from '@angular/core';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/**
 * Convierte "YYYY-MM-DD" a "01 dic 2026" sin pasar por Date,
 * para evitar el corrimiento de un día por la zona horaria.
 */
@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '';
    const [a, m, d] = valor.slice(0, 10).split('-');
    return `${d} ${MESES[Number(m) - 1] ?? m} ${a}`;
  }
}
