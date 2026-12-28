// Días de calendario en la hora del móvil. Se cuentan días y no horas, así que el cambio de hora no afecta.
import { EMPIEZA_EL_DIA } from './ajustes';

const UN_DIA = 24 * 60 * 60 * 1000;

/** Número del día de estudio. Dos fechas del mismo día dan el mismo número. */
export function dia(iso: string): number {
  const f = new Date(iso);
  const antesDeEmpezar = f.getHours() < EMPIEZA_EL_DIA ? 1 : 0;
  return Date.UTC(f.getFullYear(), f.getMonth(), f.getDate() - antesDeEmpezar) / UN_DIA;
}

/** Mediodía del día de estudio que cae `dias` después. Al mediodía ningún cambio de hora mueve el día. */
export function sumarDias(iso: string, dias: number): string {
  const f = new Date((dia(iso) + dias) * UN_DIA);
  return new Date(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate(), 12).toISOString();
}
