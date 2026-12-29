import type { Deteccion } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { resultadoDeNorma } from '../../core/normas';
import { conEstrellas, enLista, type Pregunta } from '../../core/preguntas';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';

/** Un texto con unas letras señaladas. Van subrayadas, para que se vean también sin color. */
function marcado(texto: string, marcas: number[], clase: string): (Node | string)[] {
  return Array.from(texto, (letra, i) => (marcas.includes(i) ? el('span', { className: clase, textContent: letra }) : letra));
}

/** En una norma, si se ha aplicado. En un hueco, la frase entera. En una palabra fallada, su norma y una frase. */
function debajo(d: Deteccion, p: Pregunta, diccionario: Diccionario, fichas: Fichas): Node[] {
  const acierto = d.resultado !== 'mal';
  if (p.deNorma) {
    const { norma, irregular } = p.deNorma;
    const como = resultadoDeNorma(d.suyo.texto, acierto, p.deNorma);
    const enFrase = p.hueco ? [fichas.ejemplo(enLista(p)), altavoz(enLista(p).pt)] : [];
    return acierto ? enFrase : [...enFrase, el('p', { textContent: t(irregular ? 'normas.irregular' : como === 'bien' ? 'normas.bien' : 'normas.mal') }), fichas.norma(norma)];
  }
  if (p.hueco) {
    const frase = enLista(p);
    return [...(p.porque ? [el('p', { className: 'porque', textContent: p.porque })] : []), fichas.ejemplo(frase), altavoz(frase.pt)];
  }
  const f = diccionario.abrir(p.palabra);
  return acierto ? [] : [...f.normas.map(fichas.norma), ...f.ejemplos.slice(0, 1).map(fichas.ejemplo)];
}

/** Qué ha fallado, lo suyo y la buena con sus estrellas. Lo que no tiene dato no sale. */
export function correccion(d: Deteccion, p: Pregunta, diccionario: Diccionario, fichas: Fichas, estrellas: HTMLElement): Node[] {
  const { pt } = p.palabra;
  const acierto = d.resultado !== 'mal';
  const lang = p.deNorma?.como === 'espanol' ? 'es' : 'pt-BR';
  // Lo marcado en la buena puede ser de otra forma que también vale. Entonces se marca en esa.
  const esLaPedida = d.buena.texto.length === pt.length && !d.forma;
  return [
    el('p', { className: acierto ? 'etiqueta bien' : 'etiqueta', textContent: t(`correccion.${d.que}`) }),
    ...(d.suyo.texto && d.que !== 'buena' ? [el('p', { className: 'suyo', lang }, ...marcado(d.suyo.texto, d.suyo.marcas, 'falla'))] : []),
    ...(d.otra ? [el('p', { textContent: t('correccion.significa', d.otra) })] : []),
    el('div', { className: 'palabra-y-puntos' },
      el('button', { type: 'button', className: 'pedida grande', lang, onclick: () => { fichas.abrir(p.de); } },
        ...marcado(pt, esLaPedida ? d.buena.marcas : [], 'buena')),
      ...(p.hueco ? [] : [altavoz(enLista(p).pt)]), ...(conEstrellas(p) ? [estrellas] : [])),
    ...(d.forma ? [el('p', {}, t('ejercicio.tambien'), el('span', { lang }, ...marcado(d.forma, d.buena.marcas, 'buena')))] : []),
    ...debajo(d, p, diccionario, fichas),
  ];
}
