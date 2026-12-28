import { COLORES, contar, tocaCopia, type Color, type Que } from '../../core/elegir';
import { retomar } from '../../core/orden';
import type { Modo } from '../../core/preguntas';
import type { Estado, Material, Palabra, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

interface Entorno {
  palabras: Palabra[];
  /** Lo que sigue en el curso de lo que se preguntaba en una tanda. */
  queHay: (tanda: Tanda) => readonly { id: string }[];
  /** Las que se pueden repasar, también verbos y gramática. */
  flojasDe: (estados: Estado[]) => number;
  almacen: Almacen;
  nota: HTMLElement;
  practicar: (modo: Modo, que: Que) => void;
  retomarla: (tanda: Tanda) => void;
  textos: (tipo: Material['tipo']) => void;
  normas: () => void;
  elegir: () => void;
  libro: (color?: Color) => void;
  ajustes: () => void;
}

const DIBUJOS = { memorizar: '🧠', frases: '✍️', textos: '📖', chats: '💬', normas: '🔁', gramatica: '🧩' };

export async function pantallaInicio({ palabras, queHay, flojasDe, almacen, nota, practicar, retomarla, textos, normas, elegir, libro, ajustes }: Entorno): Promise<HTMLElement> {
  const ahora = new Date().toISOString();
  const [estados, abierta, copia] = await Promise.all([almacen.estados(), almacen.tandaAbierta(), almacen.ultimaCopia()]);
  const cuenta = contar(palabras, estados, ahora);
  const flojas = flojasDe(estados);
  const aMedias = abierta && retomar(abierta, queHay(abierta));
  const quedan = aMedias ? aMedias.cola.length - aMedias.posicion : 0;
  const abrir = {
    normas, textos: () => { textos('texto'); }, chats: () => { textos('chat'); },
    memorizar: () => { practicar('memorizar', 'seguir'); }, frases: () => { practicar('frases', 'seguir'); }, gramatica: () => { practicar('gramatica', 'seguir'); },
  };

  const contadores = COLORES.map((color) => el('button', { type: 'button', className: 'contador', onclick: () => { libro(color); } },
    el('b', { textContent: String(cuenta[color]) }),
    el('span', { className: `color ${color}`, textContent: t(`color.${color}`) })));

  return el('section', { className: 'inicio' },
    el('header', { className: 'cabecera' },
      el('h1', { className: 'oculto', textContent: t('tab.inicio') }),
      el('div', { className: 'entre' }, boton(t('inicio.buscar'), () => { libro(); }, 'lupa'), nota)),
    el('div', { className: 'contadores' }, ...contadores),
    el('div', { className: 'modos' }, ...(['memorizar', 'frases', 'textos', 'chats', 'normas', 'gramatica'] as const).map((m) =>
      el('button', { type: 'button', className: 'modo', onclick: abrir[m] },
        el('span', { className: 'dibujo', ariaHidden: 'true', textContent: DIBUJOS[m] }), el('span', { textContent: t(`modo.${m}`) })))),
    boton(t('elegir.titulo'), elegir, 'linea'),
    ...(aMedias && quedan ? [el('button', { type: 'button', className: 'seguir', onclick: () => { retomarla(aMedias); } },
      el('span', { className: 'fuerte', textContent: t('inicio.donde-ibas') }),
      el('span', { className: 'gris', textContent: aMedias.fase === 'rondas' ? t('modo.memorizar') : t(quedan === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: quedan }) }))] : []),
    ...(estados.length ? [] : [el('p', { textContent: t('inicio.primera') })]),
    ...(tocaCopia(estados, copia, ahora) ? [boton(t('inicio.copia'), ajustes, 'linea')] : []),
    el('div', { className: 'pie' },
      el('div', { className: 'arreglos' },
        ...(flojas ? [boton(t('inicio.flojas'), () => { practicar('flojas', 'flojas'); })] : []),
        ...(estados.length && cuenta.gris ? [boton(t('inicio.nuevas'), () => { practicar('escribir', 'nuevas'); })] : [])),
      boton(t(estados.length ? 'inicio.seguir' : 'inicio.empezar'), () => { practicar('escribir', 'seguir'); }, 'uno')),
  );
}
