import type { ISO8601, DiaSemana } from '@/types';

/** Convierte un Date a "YYYY-MM-DD" en hora local */
export function aISO(d: Date): ISO8601 {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function hoyISO(): ISO8601 {
  return aISO(new Date());
}

/** Interpreta "YYYY-MM-DD" como Date local */
export function parseISO(iso: ISO8601): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

export function sumarDias(iso: ISO8601, n: number): ISO8601 {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}

/** Día de la semana: 0 = domingo ... 6 = sábado */
export function diaSemana(iso: ISO8601): DiaSemana {
  return parseISO(iso).getDay();
}

/**
 * Compara dos fechas ISO. Como "YYYY-MM-DD" es ordenable lexicográficamente,
 * se puede comparar con operadores de string.
 */
export function compararISO(a: ISO8601, b: ISO8601): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export const DIAS_SEMANA_NOMBRES: readonly string[] = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const DIAS_SEMANA_ABREV: readonly string[] = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export const TODOS_LOS_DIAS: DiaSemana[] = [0, 1, 2, 3, 4, 5, 6];

/** Fecha corta legible, p. ej. "22 nov" */
export function fechaCorta(iso: ISO8601): string {
  return parseISO(iso).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}
