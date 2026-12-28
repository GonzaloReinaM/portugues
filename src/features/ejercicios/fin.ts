import { conEstrellas, enLista, type Pregunta } from '../../core/preguntas';
import type { Estado } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { estrellasDe } from '../../ui/estrellas';
import { fila } from '../../ui/fila';
import { pausar, type Cabecera } from './cabecera';

interface Salidas {
  cabecera: Cabecera;
  almacen: Almacen;
  alFallar: (e: unknown) => void;
  ficha: (p: Pregunta) => void;
  repasar: () => void;
  otra: () => void;
  /** Con qué se sigue: tras memorizar, las mismas en frases; tras leer un texto, traducirlo. */
  tras?: { texto: string; hacer: () => void } | undefined;
  volver: () => void;
  /** Lo que se acaba de hacer, entero. */
  entero?: Node[];
  textoOtra?: string;
}

/** Lo fallado con sus estrellas, que se pueden cambiar, y por dónde seguir. Sin nota ni porcentaje. */
export function finDeTanda(falladas: { pregunta: Pregunta; estado: Estado | undefined }[], salidas: Salidas): Node[] {
  const otra = boton(salidas.textoOtra ?? t('fin.otra'), salidas.otra);
  const volver = boton(t('fin.volver'), salidas.volver);
  const { tras } = salidas;
  const repasar = [...(tras ? [boton(tras.texto, tras.hacer, 'uno')] : []), ...(falladas.length ? [boton(t('fin.repasar'), salidas.repasar, tras ? '' : 'uno')] : [])];
  if (!repasar.length) otra.className = 'uno';
  // Están donde estaba Siguiente.
  const botones = [...repasar, otra, volver];
  pausar(botones, () => { botones[0]?.focus(); });
  return [
    salidas.cabecera('', el('h1', { textContent: t('fin.hecho') })),
    ...(falladas.length ? [
      el('h2', { textContent: t('fin.falladas') }),
      el('ul', {}, ...falladas.map(({ pregunta: p, estado }) =>
        fila(enLista(p).pt, enLista(p).es, () => { salidas.ficha(p); },
          ...(conEstrellas(p) ? [estrellasDe(p.elemento, estado, (e) => salidas.almacen.guardar({ estados: [e] }), salidas.alFallar)] : [])))),
    ] : []),
    ...(salidas.entero ?? []),
    el('div', { className: 'pie' }, ...repasar, el('div', { className: 'arreglos' }, otra, volver)),
  ];
}

/** Cuando no sale ninguna palabra: lo dice y ofrece lo que sí hay. */
export function sinNada(texto: string, cabecera: Cabecera, volver: () => void, flojas?: () => void): Node[] {
  return [
    cabecera('', el('h1', { textContent: texto })),
    el('div', { className: 'pie' }, ...(flojas ? [boton(t('inicio.flojas'), flojas)] : []), boton(t('fin.volver'), volver, 'uno')),
  ];
}
