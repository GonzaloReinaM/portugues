import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';
import { pausar } from './cabecera';

interface Una<T> {
  opciones: readonly T[];
  texto: (x: T) => string;
  lengua: 'pt-BR' | 'es';
  esBuena: (x: T) => boolean;
  /** Se guarda o se apunta lo elegido. Solo entonces se ve si está bien. */
  alElegir: (x: T) => Promise<void>;
  seguir: () => void;
  alFallar: (e: unknown) => void;
}

/** Se toca una. Se ve la buena, y la suya si era otra, y sale Siguiente. */
export function elegirUna<T>({ opciones, texto, lengua, esBuena, alElegir, seguir, alFallar }: Una<T>): Node[] {
  const siguiente = boton(t('ejercicio.siguiente'), seguir, 'uno');
  siguiente.hidden = true;
  const dice = el('p', { className: 'oculto', role: 'status' });
  const botones = opciones.map((x) => {
    const b = boton(texto(x), () => {
      for (const { b: otro } of botones) otro.disabled = true;
      alElegir(x).then(() => {
        for (const y of botones) if (esBuena(y.x)) y.b.classList.add('acertada');
        if (!esBuena(x)) b.classList.add('errada');
        dice.textContent = t(esBuena(x) ? 'correccion.buena' : 'correccion.nada');
        siguiente.hidden = false;
        pausar([siguiente], () => { siguiente.focus(); });
      }).catch((e: unknown) => {
        for (const { b: otro } of botones) otro.disabled = false;
        alFallar(e);
      });
    });
    b.lang = lengua;
    return { x, b };
  });
  pausar(botones.map(({ b }) => b));
  return [el('div', { className: 'opciones' }, ...botones.map(({ b }) => b)), dice, el('div', { className: 'acciones' }, siguiente)];
}
