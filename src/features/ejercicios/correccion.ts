import type { Deteccion } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { enLista, type Pregunta } from '../../core/preguntas';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';

/** Un texto con unas letras señaladas. Van subrayadas, para que se vean también sin color. */
function marcado(texto: string, marcas: number[], clase: string): (Node | string)[] {
  return Array.from(texto, (letra, i) => (marcas.includes(i) ? el('span', { className: clase, textContent: letra }) : letra));
}

/** En un hueco, la frase entera. En una palabra fallada, su norma y una frase. */
function debajo(p: Pregunta, diccionario: Diccionario, fichas: Fichas, acierto: boolean): Node[] {
  if (p.hueco) {
    const frase = enLista(p);
    return [fichas.ejemplo(frase), altavoz(frase.pt)];
  }
  const f = diccionario.abrir(p.palabra);
  return acierto ? [] : [...f.normas.map(fichas.norma), ...f.ejemplos.slice(0, 1).map(fichas.ejemplo)];
}

/** Qué ha fallado, lo suyo y la buena con sus estrellas. Lo que no tiene dato no sale. */
export function correccion(d: Deteccion, p: Pregunta, diccionario: Diccionario, fichas: Fichas, estrellas: HTMLElement): Node[] {
  const { pt } = p.palabra;
  const acierto = d.resultado !== 'mal';
  // Lo marcado en la buena puede ser de otra forma que también vale. Entonces se marca en esa.
  const esLaPedida = d.buena.texto.length === pt.length && !d.forma;
  return [
    el('p', { className: acierto ? 'etiqueta bien' : 'etiqueta', textContent: t(`correccion.${d.que}`) }),
    ...(d.suyo.texto && d.que !== 'buena' ? [el('p', { className: 'suyo', lang: 'pt-BR' }, ...marcado(d.suyo.texto, d.suyo.marcas, 'falla'))] : []),
    ...(d.otra ? [el('p', { textContent: t('correccion.significa', d.otra) })] : []),
    el('div', { className: 'palabra-y-puntos' },
      el('button', { type: 'button', className: 'pedida grande', lang: 'pt-BR', onclick: () => { fichas.abrir(p.de); } },
        ...marcado(pt, esLaPedida ? d.buena.marcas : [], 'buena')),
      ...(p.hueco ? [] : [altavoz(pt)]), estrellas),
    ...(d.forma ? [el('p', {}, t('ejercicio.tambien'), el('span', { lang: 'pt-BR' }, ...marcado(d.forma, d.buena.marcas, 'buena')))] : []),
    ...debajo(p, diccionario, fichas, acierto),
  ];
}
