import type { Deteccion } from '../../core/detectar';
import type { Ficha } from '../../core/diccionario';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';

/** Un texto con unas letras señaladas. Van subrayadas, para que se vean también sin color. */
function marcado(texto: string, marcas: number[], clase: string): (Node | string)[] {
  return Array.from(texto, (letra, i) => (marcas.includes(i) ? el('span', { className: clase, textContent: letra }) : letra));
}

/** Qué ha fallado, lo suyo y la buena con sus estrellas. En un fallo, además, su norma y una frase. Lo que no tiene dato no sale. */
export function correccion(d: Deteccion, f: Ficha, fichas: Fichas, estrellas: HTMLElement): Node[] {
  const acierto = d.resultado !== 'mal';
  // Lo marcado en la buena puede ser de otra forma que también vale. Entonces se marca en esa.
  const esLaPedida = d.buena.texto.length === f.pt.length && !d.forma;
  return [
    el('p', { className: acierto ? 'etiqueta bien' : 'etiqueta', textContent: t(`correccion.${d.que}`) }),
    ...(d.suyo.texto && d.que !== 'buena' ? [el('p', { className: 'suyo', lang: 'pt-BR' }, ...marcado(d.suyo.texto, d.suyo.marcas, 'falla'))] : []),
    ...(d.otra ? [el('p', { textContent: t('correccion.significa', d.otra) })] : []),
    el('div', { className: 'palabra-y-puntos' },
      el('button', { type: 'button', className: 'pedida grande', lang: 'pt-BR', onclick: () => { fichas.abrir(f); } },
        ...marcado(f.pt, esLaPedida ? d.buena.marcas : [], 'buena')),
      altavoz(f.pt), estrellas),
    ...(d.forma ? [el('p', {}, t('ejercicio.tambien'), el('span', { lang: 'pt-BR' }, ...marcado(d.forma, d.buena.marcas, 'buena')))] : []),
    ...(acierto ? [] : [...f.normas.map(fichas.norma), ...f.ejemplos.slice(0, 1).map(fichas.ejemplo)]),
  ];
}
