import { ponerAMano, siguienteNivel } from '../../core/estrellas';
import { traduccion } from '../../core/texto';
import type { Estado, Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { fila } from '../../ui/fila';
import { puntos } from '../../ui/puntos';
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
  /** Las estrellas de una palabra. Se pintan otra vez solo cuando el cambio está guardado. */
  function estrellas(id: string, estado: Estado | undefined): HTMLElement {
    let guardando = false;
    const pieza = puntos(estado?.estrellas, () => {
      if (guardando) return;
      guardando = true;
      const nuevo = ponerAMano(id, estado, siguienteNivel(estado?.estrellas));
      salidas.almacen.guardar({ estados: [nuevo] })
        .then(() => {
          const nueva = estrellas(id, nuevo);
          pieza.replaceWith(nueva);
          nueva.focus();
        })
        .catch(salidas.alFallar)
        .finally(() => { guardando = false; });
    });
    return pieza;
  }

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
        fila(palabra.pt, traduccion(palabra), () => { salidas.ficha(palabra); }, estrellas(palabra.id, estado)))),
    ] : []),
    el('div', { className: 'pie' }, ...repasar, el('div', { className: 'arreglos' }, otra, volver)),
  ];
}
