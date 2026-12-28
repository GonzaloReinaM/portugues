import { traduccion } from '../../core/texto';
import type { Estado, Palabra } from '../../core/tipos';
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
  ficha: (p: Palabra) => void;
  repasar: () => void;
  otra: () => void;
  volver: () => void;
}

/** Lo fallado con sus estrellas, que se pueden cambiar, y por dónde seguir. Sin nota ni porcentaje. */
export function finDeTanda(falladas: { palabra: Palabra; estado: Estado | undefined }[], salidas: Salidas): Node[] {
  const otra = boton(t('fin.otra'), salidas.otra);
  const volver = boton(t('fin.volver'), salidas.volver);
  const repasar = falladas.length ? [boton(t('fin.repasar'), salidas.repasar, 'uno')] : [];
  if (!repasar.length) otra.className = 'uno';
  // Están donde estaba Siguiente.
  const botones = [...repasar, otra, volver];
  pausar(botones, () => { botones[0]?.focus(); });
  return [
    salidas.cabecera('', el('h1', { textContent: t('fin.hecho') })),
    ...(falladas.length ? [
      el('h2', { textContent: t('fin.falladas') }),
      el('ul', {}, ...falladas.map(({ palabra, estado }) =>
        fila(palabra.pt, traduccion(palabra), () => { salidas.ficha(palabra); }, estrellasDe(palabra.id, estado, (e) => salidas.almacen.guardar({ estados: [e] }), salidas.alFallar)))),
    ] : []),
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
