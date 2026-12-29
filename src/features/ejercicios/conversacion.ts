import type { Frase } from '../../core/textos';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { trozosTocables, verPorque, type Tocar } from './trozos';

interface Con {
  fichas: Fichas;
  /** Tocar una palabra de lo que se está leyendo ahora. En lo de antes abre su ficha. */
  tocar: Tocar;
  /** Lo que se escribió en ese mensaje. */
  suyo: (id: string) => Promise<string>;
  alFallar: (e: unknown) => void;
}

/** Los mensajes hasta uno, o todos. `ahora` son los que se acaban de recibir. */
export function conversacion(frases: readonly Frase[], hasta: Frase | undefined, ahora: ReadonlySet<Frase>, { fichas, tocar, suyo, alFallar }: Con): HTMLElement {
  const fin = hasta ? frases.indexOf(hasta) + (hasta.quien === 'yo' ? 0 : 1) : frases.length;
  /** Debajo del mensaje, y al tocar otra vez se quita. */
  const alterna = (texto: string, linea: HTMLElement, mensaje: HTMLElement): void => {
    if (linea.isConnected) linea.remove();
    else {
      linea.textContent = texto;
      mensaje.append(linea);
      linea.scrollIntoView({ block: 'nearest' });
    }
  };
  return el('div', { className: 'charla' }, el('div', { className: 'mensajes' }, ...frases.slice(0, fin).map((f) => {
    const linea = el('p', { className: 'gris' });
    if (f.quien === 'yo') {
      const mensaje: HTMLElement = el('div', { className: 'globo yo' }, el('button', {
        type: 'button', lang: 'pt-BR', textContent: f.pt,
        onclick: () => { suyo(f.id).then((texto) => { alterna(texto, linea, mensaje); }).catch(alFallar); },
      }));
      return mensaje;
    }
    const porque = verPorque(f.entera, fichas);
    const mensaje: HTMLElement = el('div', { className: ahora.has(f) ? 'globo leyendo' : 'globo' },
      el('p', { lang: 'pt-BR' }, ...trozosTocables(f.entera, fichas, ahora.has(f) ? tocar : fichas.abrir)),
      el('div', { className: 'entre' }, boton(t('leer.traduccion'), () => { alterna(f.es, linea, mensaje); }, 'linea'), ...porque.boton, altavoz(f.pt)), porque.sitio);
    return mensaje;
  })));
}
