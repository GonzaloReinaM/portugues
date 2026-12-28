// Practicar las normas de conversión: qué palabras lleva cada grupo y si se ha aplicado la norma.
import { normalizar } from './corregir';
import { sinTildes } from './texto';
import type { Norma } from './tipos';

export interface DeNorma {
  norma: Norma;
  /** Se salta la norma. */
  irregular: boolean;
  /** La pareja de la que sale. En una tanda va una vez, sea en la dirección que sea. */
  par: string;
  /** Una palabra suelta o dentro de una frase, para escribir en portugués, o al revés. */
  como: 'palabra' | 'frase' | 'espanol';
}

/** Lo que se elige: una norma, las que se la saltan, todas las normas juntas o todo sin avisar. */
export const GRUPO = { irregulares: '-irregulares', mezcladas: 'mezcladas', todo: 'todo' } as const;

/** Las frases solo salen en todo mezclado. */
export function enGrupo({ norma, irregular, como }: DeNorma, grupo: string): boolean {
  if (grupo === GRUPO.todo) return true;
  if (como === 'frase') return false;
  if (grupo === GRUPO.mezcladas) return !irregular;
  return grupo === (irregular ? norma.id + GRUPO.irregulares : norma.id);
}

/** Finales que siguen la misma norma que otro. */
const TAMBIEN: Record<string, string> = { '-dad': '-tad', '-ero': '-era', '-eiro': '-eira' };
/** Solo cambian al empezar la palabra: *filho* también lleva una h. */
const AL_PRINCIPIO = ['h', 'll'];

/** Si en la última palabra está lo que pone la norma y ya no está lo que quita. Las tildes no cuentan, la ç sí. */
function aplicada(escrito: string, { norma: { regla }, como }: DeNorma): boolean {
  const palabra = sinTildes(normalizar(escrito).split(' ').at(-1) ?? '');
  const [quita = '', pone = ''] = sinTildes(regla).split(' → ');
  const acaba = (final: string): boolean => [final, TAMBIEN[final] ?? final].some((f) => palabra.endsWith(f.slice(1)));
  // Al español basta con que esté lo suyo: *respuesta* lleva ue y también una o.
  if (como === 'espanol') return quita.startsWith('-') ? acaba(quita) : palabra.includes(quita);
  if (quita.startsWith('-')) return acaba(pone);
  if (AL_PRINCIPIO.includes(quita)) return palabra.startsWith(pone);
  return palabra.includes(pone) && !palabra.includes(quita);
}

/** Resultado de la norma, aparte del de la palabra. En una irregular fallada sin aplicar la norma no se puede saber. */
export function resultadoDeNorma(escrito: string, acertada: boolean, de: DeNorma): 'bien' | 'mal' | undefined {
  if (acertada) return 'bien';
  if (de.irregular) return aplicada(escrito, de) ? 'mal' : undefined;
  return aplicada(escrito, de) ? 'bien' : 'mal';
}
