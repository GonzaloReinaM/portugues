// Practicar las normas de conversión: qué palabras lleva cada grupo y si se ha aplicado la norma.
import { normalizar } from './corregir';
import { sinTildes } from './texto';
import type { Norma } from './tipos';

export interface DeNorma {
  norma: Norma;
  /** Se salta la norma. */
  irregular: boolean;
}

/** Lo que se elige: una norma, las que se la saltan, todas las normas juntas o todo sin avisar. */
export const GRUPO = { irregulares: '-irregulares', mezcladas: 'mezcladas', todo: 'todo' } as const;

export function enGrupo({ norma, irregular }: DeNorma, grupo: string): boolean {
  if (grupo === GRUPO.todo) return true;
  if (grupo === GRUPO.mezcladas) return !irregular;
  return grupo === (irregular ? norma.id + GRUPO.irregulares : norma.id);
}

/** Si en la última palabra está lo que pone la norma y ya no está lo que quita. Las tildes no cuentan, la ç sí. */
function aplicada(escrito: string, { regla }: Norma): boolean {
  const palabra = sinTildes(normalizar(escrito).split(' ').at(-1) ?? '');
  const [quita = '', pone = ''] = sinTildes(regla).split(' → ');
  if (quita.startsWith('-')) return palabra.endsWith(pone.slice(1));
  return palabra.includes(pone) && !palabra.includes(quita);
}

/** Resultado de la norma, aparte del de la palabra. En una irregular fallada sin aplicar la norma no se puede saber. */
export function resultadoDeNorma(escrito: string, acertada: boolean, { norma, irregular }: DeNorma): 'bien' | 'mal' | undefined {
  if (acertada) return 'bien';
  if (irregular) return aplicada(escrito, norma) ? 'mal' : undefined;
  return aplicada(escrito, norma) ? 'bien' : 'mal';
}
