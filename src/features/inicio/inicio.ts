import { COLORES, contar, tocaCopia, type Color, type Que } from '../../core/elegir';
import { laAbierta, retomar } from '../../core/orden';
import type { Modo } from '../../core/preguntas';
import { LEER, listar, paraHoy, type Texto } from '../../core/textos';
import type { Estado, Material, Palabra, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { barra } from '../../ui/barra';
import { boton, el } from '../../ui/el';
import { dibujar } from '../../ui/icono';
import { resumen } from '../../ui/material';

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
  /** Los textos y los chats: para proponer uno y para decir cuál está a medias. */
  lecturas: readonly Texto[];
  leer: (texto: Texto) => void;
  normas: () => void;
  /** Las frases hechas, por situación. */
  expresiones: () => void;
  escuchar: () => void;
  elegir: () => void;
  libro: (color?: Color) => void;
  ajustes: () => void;
}

const DIBUJOS = { memorizar: '🧠', frases: '✍️', textos: '📖', chats: '💬', normas: '🔁', gramatica: '🧩', expresiones: '✈️', escuchar: '👂' };

/** Algo por lo que seguir: qué es, cómo se llama y su detalle. La primera es la que más se ve. */
const tarjeta = (encima: string, titulo: string, detalle: string, alTocar: () => void): HTMLElement =>
  el('button', { type: 'button', className: 'tarjeta', onclick: alTocar },
    el('span', { className: 'dentro' }, el('span', { className: 'encima', textContent: encima }), el('span', { className: 'fuerte', textContent: titulo }), ...(detalle ? [el('span', { className: 'gris', textContent: detalle })] : [])),
    dibujar('flecha'));

export async function pantallaInicio({ palabras, queHay, flojasDe, almacen, nota, practicar, retomarla, textos, lecturas, leer, normas, expresiones, escuchar, elegir, libro, ajustes }: Entorno): Promise<HTMLElement> {
  const ahora = new Date().toISOString();
  const [estados, copia, tandas] = await Promise.all([almacen.estados(), almacen.ultimaCopia(), almacen.tandas()]);
  const abierta = laAbierta(tandas);
  const cuenta = contar(palabras, estados, ahora);
  const flojas = flojasDe(estados);
  const aMedias = abierta && retomar(abierta, queHay(abierta));
  const quedan = aMedias ? aMedias.cola.length - aMedias.posicion : 0;
  const suyo = lecturas.find((x) => x.id === aMedias?.material);
  const queFalta = aMedias?.fase === 'rondas' ? t('modo.memorizar') : aMedias?.fase === LEER ? t('inicio.leyendo') : t(quedan === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: quedan });
  const lectura = paraHoy(listar(lecturas.filter((x) => x.tipo === 'texto'), tandas, estados, ahora));
  const abrir = {
    normas, expresiones, escuchar, textos: () => { textos('texto'); }, chats: () => { textos('chat'); },
    memorizar: () => { practicar('memorizar', 'seguir'); }, frases: () => { practicar('frases', 'seguir'); }, gramatica: () => { practicar('gramatica', 'seguir'); },
  };

  const contadores = COLORES.map((color) => el('button', { type: 'button', className: 'contador', onclick: () => { libro(color); } },
    el('b', { textContent: String(cuenta[color]) }),
    el('span', { className: `color ${color}`, textContent: t(`color.${color}`) })));

  const buscar = boton(t('inicio.buscar'), () => { libro(); }, 'lupa');
  buscar.prepend(dibujar('lupa'));

  return el('section', { className: 'inicio' },
    el('header', { className: 'cabecera' },
      el('h1', { className: 'oculto', textContent: t('tab.inicio') }),
      el('div', { className: 'entre' }, buscar, nota)),
    ...(aMedias && quedan ? [tarjeta(t('inicio.donde-ibas'), suyo?.titulo ?? queFalta, suyo ? queFalta : '', () => { retomarla(aMedias); })] : []),
    ...(lectura && lectura.texto.id !== (quedan && aMedias?.material) ? [tarjeta(t('inicio.leer'), lectura.texto.titulo, resumen(lectura), () => { leer(lectura.texto); })] : []),
    el('div', { className: 'hoja' },
      el('div', { className: 'entre' }, el('h2', { textContent: t('inicio.practicar') }), boton(t('elegir.titulo'), elegir, 'linea')),
      el('div', { className: 'modos' }, ...(['textos', 'chats', 'escuchar', 'expresiones', 'frases', 'memorizar', 'normas', 'gramatica'] as const).map((m) =>
        el('button', { type: 'button', className: 'modo', onclick: abrir[m] },
          el('span', { className: 'dibujo', ariaHidden: 'true', textContent: DIBUJOS[m] }), el('span', { textContent: t(`modo.${m}`) }))))),
    el('div', { className: 'hoja' },
      el('div', { className: 'entre' }, el('h2', { textContent: t('inicio.palabras') }), el('span', { className: 'gris', textContent: t('inicio.vistas', { n: palabras.length - cuenta.gris, total: palabras.length }) })),
      barra(COLORES.map((clase) => ({ clase, cuantas: cuenta[clase] }))), el('div', { className: 'contadores' }, ...contadores),
      ...(estados.length ? [el('div', { className: 'arreglos' },
        ...(flojas ? [boton(t('inicio.flojas'), () => { practicar('flojas', 'flojas'); })] : []),
        ...(cuenta.gris ? [boton(t('inicio.nuevas'), () => { practicar('escribir', 'nuevas'); })] : []))] : [])),
    ...(estados.length ? [] : [el('p', { textContent: t('inicio.primera') }), boton(t('inicio.recuperar'), ajustes, 'linea')]),
    ...(tocaCopia(estados, copia, ahora) ? [boton(t('inicio.copia'), ajustes, 'linea')] : []),
    el('div', { className: 'pie' },
      boton(t(estados.length ? 'inicio.seguir' : 'inicio.empezar'), () => { practicar('flojas', 'seguir'); }, 'uno')),
  );
}
