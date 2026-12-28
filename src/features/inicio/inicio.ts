import { COLORES, contar, tocaCopia, type Color, type Que } from '../../core/elegir';
import { pasoDe, retomar } from '../../core/orden';
import { modoDe, type Modo, type Pregunta } from '../../core/preguntas';
import type { Palabra, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

interface Entorno {
  palabras: Palabra[];
  preguntas: Record<Modo, Pregunta[]>;
  almacen: Almacen;
  nota: HTMLElement;
  practicar: (modo: Modo, que: Que | Tanda) => void;
  normas: () => void;
  libro: (color?: Color) => void;
  ajustes: () => void;
}

const DIBUJOS = { memorizar: '🧠', frases: '💬', normas: '🔁', gramatica: '🧩' };

export async function pantallaInicio({ palabras, preguntas, almacen, nota, practicar, normas, libro, ajustes }: Entorno): Promise<HTMLElement> {
  const ahora = new Date().toISOString();
  const [estados, abierta, copia] = await Promise.all([almacen.estados(), almacen.tandaAbierta(), almacen.ultimaCopia()]);
  const cuenta = contar(palabras, estados, ahora);
  const flojas = cuenta.rojo + cuenta.amarillo;
  const modo = abierta && modoDe(abierta);
  const aMedias = modo && retomar(abierta, preguntas[modo]);
  const quedan = aMedias && pasoDe(aMedias, preguntas[modo], new Set()) ? aMedias.cola.length - aMedias.posicion : 0;

  const contadores = COLORES.map((color) => el('button', { type: 'button', className: 'contador', onclick: () => { libro(color); } },
    el('b', { textContent: String(cuenta[color]) }),
    el('span', { className: `color ${color}`, textContent: t(`color.${color}`) })));

  return el('section', { className: 'inicio' },
    el('header', { className: 'cabecera' },
      el('h1', { className: 'oculto', textContent: t('tab.inicio') }),
      el('div', { className: 'entre' }, boton(t('inicio.buscar'), () => { libro(); }, 'lupa'), nota)),
    el('div', { className: 'contadores' }, ...contadores),
    el('div', { className: 'modos' }, ...(['memorizar', 'frases', 'normas', 'gramatica'] as const).map((m) =>
      el('button', { type: 'button', className: 'modo', onclick: () => { if (m === 'normas') normas(); else practicar(m, 'seguir'); } },
        el('span', { className: 'dibujo', ariaHidden: 'true', textContent: DIBUJOS[m] }), el('span', { textContent: t(`modo.${m}`) })))),
    ...(aMedias && quedan ? [el('button', { type: 'button', className: 'seguir', onclick: () => { practicar(modo, aMedias); } },
      el('span', { className: 'fuerte', textContent: t('inicio.donde-ibas') }),
      el('span', { className: 'gris', textContent: aMedias.fase === 'rondas' ? t('modo.memorizar') : t(quedan === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: quedan }) }))] : []),
    ...(estados.length ? [] : [el('p', { textContent: t('inicio.primera') })]),
    ...(tocaCopia(estados, copia, ahora) ? [boton(t('inicio.copia'), ajustes, 'linea')] : []),
    el('div', { className: 'pie' },
      el('div', { className: 'arreglos' },
        ...(flojas ? [boton(t('inicio.flojas'), () => { practicar('escribir', 'flojas'); })] : []),
        ...(estados.length && cuenta.gris ? [boton(t('inicio.nuevas'), () => { practicar('escribir', 'nuevas'); })] : [])),
      boton(t(estados.length ? 'inicio.seguir' : 'inicio.empezar'), () => { practicar('escribir', 'seguir'); }, 'uno')),
  );
}
