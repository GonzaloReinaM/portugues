import es from './es.json';

export type Clave = keyof typeof es;

export function t(clave: Clave, datos: Record<string, string | number> = {}): string {
  return es[clave].replace(/\{(\w+)\}/g, (_, k: string) => String(datos[k] ?? ''));
}
