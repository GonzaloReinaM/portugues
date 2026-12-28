import { traduccion } from '../../core/texto';
import { t } from '../../i18n/t';
import type { Ficha } from '../../core/diccionario';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { pausar, type Cabecera } from './cabecera';

/** Enseña una palabra nueva con una frase. No guarda nada: eso es de la pregunta, que viene después. */
export function verPalabra(f: Ficha, quedan: string, cabecera: Cabecera, fichas: Fichas, seguir: () => void): Node[] {
  const ok = boton(t('ejercicio.seguir'), seguir, 'uno');
  pausar([ok], () => { ok.focus(); });
  return [
    cabecera(quedan, el('p', { textContent: t('ejercicio.nueva') }), el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt })),
    el('p', { className: 'traduccion', textContent: traduccion(f) }),
    el('p', { className: 'gris', textContent: f.pista }),
    altavoz(f.pt),
    ...f.ejemplos.slice(0, 1).map(fichas.ejemplo),
    el('div', { className: 'acciones' }, ok),
  ];
}
