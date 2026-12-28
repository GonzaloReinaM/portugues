import { cuatroDichas, siguientes, type Dicha } from '../../core/oir';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import { crearCabecera } from './cabecera';
import { elegirUna } from './una';

interface Entorno {
  /** Entre las que se elige. */
  todas: readonly Dicha[];
  /** Suena y se elige qué quiere decir. Si no, sale en español y se elige cómo se dice. */
  oir: boolean;
  nota: HTMLElement;
  salir: () => void;
  alFallar: (e: unknown) => void;
}

/** Frases hechas, de oído o por situación. La fallada vuelve al final. No toca las estrellas ni guarda nada. */
export function pantallaOir({ todas, oir, nota, salir, alFallar }: Entorno): HTMLElement {
  const caja = el('section', { className: 'ejercicio' });
  const salidas = new Set<string>();
  let cola: Dicha[] = [];
  let total = 0;
  const cabecera = crearCabecera(nota, salir, () => 1 - cola.length / total);

  function empezar(): void {
    if (todas.every((d) => salidas.has(d.id))) salidas.clear();
    cola = siguientes(todas, salidas);
    total = cola.length;
    pintar();
  }

  /** Lo que se ve al contestar: cómo se escribe, cómo suena y qué quiere decir. */
  const entera = (d: Dicha): HTMLElement => el('div', { className: 'caja' },
    el('div', { className: 'entre' }, el('p', { className: 'fuerte', lang: 'pt-BR', textContent: d.pt }), altavoz(d.pt)), el('p', { textContent: d.es }));

  function pintar(): void {
    const [d] = cola;
    if (!d) {
      caja.replaceChildren(cabecera('', el('h1', { textContent: t('fin.hecho') })), el('p', { className: 'gris', textContent: t('oir.sinEstrellas') }),
        el('div', { className: 'pie' }, boton(t('fin.otra'), empezar, 'uno'), boton(t('fin.volver'), salir)));
      return;
    }
    const escrito = el('p', { className: 'leyendo', lang: 'pt-BR', textContent: d.pt, hidden: true });
    const ver = boton(t('oir.ver'), () => { escrito.hidden = false; ver.hidden = true; }, 'linea');
    caja.replaceChildren(
      cabecera(t(cola.length === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: cola.length }), el('h1', { textContent: oir ? t('oir.que') : d.es }),
        ...(oir ? [altavoz(d.pt, { nombre: t('oir.otra'), yaMismo: true }), ver, escrito] : [])),
      ...elegirUna({
        opciones: cuatroDichas(d, todas), texto: (x) => (oir ? x.es : x.pt), lengua: oir ? 'es' : 'pt-BR', esBuena: (x) => x.id === d.id,
        alElegir: (x) => {
          salidas.add(d.id);
          cola = [...cola.slice(1), ...(x.id === d.id ? [] : [d])];
          ver.hidden = true;
          escrito.hidden = true;
          caja.querySelector('.opciones')?.after(entera(d));
          return Promise.resolve();
        },
        seguir: pintar, alFallar,
      }));
  }

  empezar();
  return caja;
}
