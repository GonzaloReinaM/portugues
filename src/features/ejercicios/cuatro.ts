import { opciones, type Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import type { Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import { pausar, type Cabecera } from './cabecera';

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
  const lengua = (suya: boolean): string => (suya ? 'pt-BR' : 'es');
  const siguiente = boton(t('ejercicio.siguiente'), seguir, 'uno');
  siguiente.hidden = true;
  const dice = el('p', { className: 'oculto', role: 'status' });
  const botones = opciones(palabra, palabras).map((p) => {
    const b = boton(delPortugues ? traduccion(p) : p.pt, () => {
      for (const { b: otro } of botones) otro.disabled = true;
      guardar(p).then(() => {
        for (const x of botones) if (x.p.id === palabra.id) x.b.classList.add('acertada');
        if (p.id !== palabra.id) b.classList.add('errada');
        dice.textContent = t(p.id === palabra.id ? 'correccion.buena' : 'correccion.nada');
        siguiente.hidden = false;
        pausar([siguiente], () => { siguiente.focus(); });
      }).catch((e: unknown) => {
        for (const { b: otro } of botones) otro.disabled = false;
        alFallar(e);
      });
    });
    b.lang = lengua(!delPortugues);
    return { p, b };
  });
  pausar(botones.map(({ b }) => b));
  return [
    cabecera(quedan,
      el('h1', { lang: lengua(delPortugues), textContent: delPortugues ? palabra.pt : traduccion(palabra) }),
      el('p', { textContent: delPortugues ? '' : palabra.pista })),
    ...(delPortugues ? [altavoz(palabra.pt)] : []),
    el('div', { className: 'opciones' }, ...botones.map(({ b }) => b)),
    dice,
    el('div', { className: 'acciones' }, siguiente),
  ];
}
