import { opciones, type Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import type { Palabra } from '../../core/tipos';
import { altavoz } from '../../ui/altavoz';
import { el } from '../../ui/el';
import type { Cabecera } from './cabecera';
import { elegirUna } from './una';

interface Test {
  pregunta: Pregunta;
  palabras: readonly Palabra[];
  /** Sale en portugués y se elige en español. Si no, al revés. */
  delPortugues: boolean;
  quedan: string;
  cabecera: Cabecera;
  /** Guarda lo elegido. Solo entonces se ve si está bien. */
  guardar: (elegida: Palabra) => Promise<void>;
  seguir: () => void;
  alFallar: (e: unknown) => void;
}

/** Test de 4. Al tocar una se ve la buena, y la suya si era otra. */
export function cuatro({ pregunta: { palabra }, palabras, delPortugues, quedan, cabecera, guardar, seguir, alFallar }: Test): Node[] {
  return [
    cabecera(quedan,
      el('h1', { lang: delPortugues ? 'pt-BR' : 'es', textContent: delPortugues ? palabra.pt : traduccion(palabra) }),
      el('p', { textContent: delPortugues ? '' : palabra.pista })),
    ...(delPortugues ? [altavoz(palabra.pt)] : []),
    ...elegirUna({
      opciones: opciones(palabra, palabras), texto: (p) => (delPortugues ? traduccion(p) : p.pt), lengua: delPortugues ? 'es' : 'pt-BR',
      esBuena: (p) => p.id === palabra.id, alElegir: guardar, seguir, alFallar,
    }),
  ];
}
