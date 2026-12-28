import { COLORES, contar, tocaCopia, type Color, type Que } from '../../core/elegir';
import { pasoDe, retomar } from '../../core/orden';
import type { Palabra, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

interface Entorno {
  palabras: Palabra[];
  almacen: Almacen;
  nota: HTMLElement;
  practicar: (que: Que | Tanda) => void;
  libro: (color?: Color) => void;
  ajustes: () => void;
}

export async function pantallaInicio({ palabras, almacen, nota, practicar, libro, ajustes }: Entorno): Promise<HTMLElement> {
  const ahora = new Date().toISOString();
  const [estados, abierta, copia] = await Promise.all([almacen.estados(), almacen.tandaAbierta(), almacen.ultimaCopia()]);
  const cuenta = contar(palabras, estados, ahora);
  const flojas = cuenta.rojo + cuenta.amarillo;
  const aMedias = abierta && retomar(abierta, palabras);
  const quedan = aMedias && pasoDe(aMedias, palabras, new Set()) ? aMedias.cola.length - aMedias.posicion : 0;

  const contadores = COLORES.map((color) => el('button', { type: 'button', className: 'contador', onclick: () => { libro(color); } },
    el('b', { textContent: String(cuenta[color]) }),
    el('span', { className: `color ${color}`, textContent: t(`color.${color}`) })));

  return el('section', { className: 'inicio' },
    el('header', { className: 'cabecera' },
      el('h1', { className: 'oculto', textContent: t('tab.inicio') }),
      el('div', { className: 'entre' }, boton(t('inicio.buscar'), () => { libro(); }, 'lupa'), nota)),
    el('div', { className: 'contadores' }, ...contadores),
    ...(aMedias && quedan ? [el('button', { type: 'button', className: 'seguir', onclick: () => { practicar(aMedias); } },
      el('span', { className: 'fuerte', textContent: t('inicio.donde-ibas') }),
      el('span', { className: 'gris', textContent: t(quedan === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: quedan }) }))] : []),
    ...(estados.length ? [] : [el('p', { textContent: t('inicio.primera') })]),
    ...(tocaCopia(estados, copia, ahora) ? [boton(t('inicio.copia'), ajustes, 'linea')] : []),
    el('div', { className: 'pie' },
      el('div', { className: 'arreglos' },
        ...(flojas ? [boton(t('inicio.flojas'), () => { practicar('flojas'); })] : []),
        ...(estados.length && cuenta.gris ? [boton(t('inicio.nuevas'), () => { practicar('nuevas'); })] : [])),
      boton(t(estados.length ? 'inicio.seguir' : 'inicio.empezar'), () => { practicar('seguir'); }, 'uno')),
  );
}
