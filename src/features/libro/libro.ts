import { EJEMPLOS, HALLADAS } from '../../core/ajustes';
import { esBloque } from '../../core/bloques';
import { conEsasPalabras, type Grande } from '../../core/buscar';
import { COLORES, colorDe, type Color } from '../../core/elegir';
import type { Diccionario } from '../../core/diccionario';
import { porTema } from '../../core/oir';
import type { Contenido, Estado, Estructura, Expresion, Palabra, Verbo } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { estrellasDe } from '../../ui/estrellas';
import { paginaGramatica, paginaNorma } from '../../ui/gramatica';
import { listaDiccionario, listaExpresiones, listaFichas, listaVerbos } from './listas';
import { plegado } from '../../ui/plegado';

const VISTAS = ['vocabulario', 'bloques', 'verbos', 'gramatica', 'expresiones', 'puntos'] as const;
export type Vista = (typeof VISTAS)[number];

interface Entorno {
  contenido: Contenido;
  /** Las de los textos que se pueden guardar. */
  mias: readonly Palabra[];
  diccionario: Diccionario;
  fichas: Fichas;
  almacen: Almacen;
  nota: HTMLElement;
  alFallar: (e: unknown) => void;
  /** Al llegar desde un contador de Inicio, solo las de ese color. */
  color?: Color | undefined;
  buscando: boolean;
  /** Por dónde se abre. */
  por?: Vista | undefined;
  /** El diccionario grande. Se carga al buscar. */
  grande: () => Promise<Grande>;
  practicar: (punto: number) => void;
  /** Una página de gramática. */
  practicarPagina: (id: string) => void;
  practicarBloques: () => void;
  /** Las frases hechas de una situación. */
  practicarFrases: (cuales: Expresion[]) => void;
}

export async function pantallaLibro({ contenido, mias, diccionario, fichas, almacen, nota, alFallar, color, buscando, practicar, practicarPagina, practicarBloques, practicarFrases, por = 'vocabulario', grande }: Entorno): Promise<HTMLElement> {
  const estados = new Map((await almacen.estados()).map((e) => [e.id, e]));
  const ahora = new Date().toISOString();
  const cuerpo = el('div');
  const barra = el('div', { className: 'vistas dos-filas' });
  const campo = el('input', { type: 'search', ariaLabel: t('libro.buscar'), placeholder: t('libro.buscar'), autocomplete: 'off' });
  let vista = por;
  let filtro = color;
  let cargado: Grande | undefined;

  const guardar = async (e: Estado): Promise<void> => {
    await almacen.guardar({ estados: [e] });
    estados.set(e.id, e);
  };
  const lista = (palabras: Palabra[]): HTMLElement => (palabras.length
    ? listaFichas(palabras, fichas, estados, guardar, alFallar)
    : el('p', { className: 'gris', textContent: t('libro.vacio') }));
  const guardadas = mias.filter((p) => estados.has(p.id));
  const porNombre = contenido.palabras.toSorted((a, b) => a.pt.localeCompare(b.pt, 'pt'));

  function filtros(): HTMLElement {
    return el('div', { className: 'vistas', role: 'group' }, ...[undefined, ...COLORES].map((c) => {
      const b = boton(c ? t(`color.${c}`) : t('libro.todas'), () => { filtro = c; pintar(); });
      b.ariaPressed = String(c === filtro);
      return b;
    }));
  }

  /** De algunos tiempos no hay ejercicios, y unas estrellas ahí no se moverían nunca. */
  const sePractican = new Set(contenido.huecos.map((h) => h.elemento));
  const estrellas = (id: string): HTMLElement => estrellasDe(id, estados.get(id), guardar, alFallar);
  const verbos = (suyos: readonly Verbo[]): HTMLElement[] => listaVerbos(suyos, (v) => (sePractican.has(v.id) ? [estrellas(v.id)] : []));
  const pagina = (g: Estructura): HTMLElement => plegado(g.titulo, () => [
    estrellas(g.id), boton(t('libro.practicar'), () => { practicarPagina(g.id); }), paginaGramatica(g, fichas.texto)]);

  const vistas: Record<Vista, () => Node[]> = {
    vocabulario: () => [
      ...(guardadas.length ? [plegado(t('mias.titulo', { n: guardadas.length }), () => [lista(guardadas)])] : []),
      filtros(),
      el('p', { className: 'gris', textContent: t('libro.sinRevisar') }),
      lista(porNombre.filter((p) => !filtro || colorDe(estados.get(p.id), ahora) === filtro)),
    ],
    bloques: () => [
      el('p', { className: 'gris', textContent: t('libro.van-juntas') }),
      boton(t('libro.practicar'), practicarBloques),
      lista(contenido.palabras.filter(esBloque).toSorted((a, b) => Number(b.tipo === 'bloque') - Number(a.tipo === 'bloque') || a.punto - b.punto)),
    ],
    verbos: () => verbos(contenido.verbos),
    gramatica: () => contenido.gramatica.map(pagina),
    expresiones: () => porTema(contenido.expresiones).map(({ tema, suyas }) =>
      plegado(tema || t('libro.diaria'), () => [boton(t('libro.practicar'), () => { practicarFrases(suyas); }), ...listaExpresiones(suyas, fichas.texto)])),
    puntos: () => [...new Set(contenido.palabras.map((p) => p.punto))].sort((a, b) => a - b).flatMap((n) => [
      el('h2', { textContent: t('libro.punto', { n }) }),
      boton(t('elegir.practicar', { n }), () => { practicar(n); }),
      ...contenido.gramatica.filter((g) => g.punto === n).map(pagina),
      ...[contenido.verbos.filter((v) => v.punto === n)].filter((l) => l.length)
        .map((l) => plegado(t('libro.verbos'), () => verbos(l))),
      ...contenido.normas.filter((x) => x.punto === n).map((x) => plegado(x.regla, () => [paginaNorma(x)])),
      ...[contenido.expresiones.filter((e) => e.punto === n)].filter((l) => l.length)
        .map((l) => plegado(t('libro.expresiones'), () => listaExpresiones(l, fichas.texto))),
      plegado(t('libro.vocabulario'), () => [lista(porNombre.filter((p) => p.punto === n))]),
    ]),
  };

  /** Primero las del curso. Las del diccionario salen debajo, y hasta que no se ha cargado no se dice que no hay. */
  function halladas(consulta: string): Node[] {
    const delCurso = diccionario.buscar(consulta, cargado?.lemas(consulta));
    const otras = cargado?.buscar(consulta) ?? [];
    const frases = consulta.length > 1 ? conEsasPalabras(contenido.expresiones, consulta).slice(0, HALLADAS) : [];
    // Con una sola palabra del curso, sus frases ya están en su ficha.
    const ejemplos = consulta.includes(' ') || !delCurso.length ? conEsasPalabras(contenido.ejemplos, consulta).slice(0, EJEMPLOS) : [];
    if (!delCurso.length && !otras.length && !frases.length && !ejemplos.length) return cargado ? [el('p', { className: 'gris', textContent: t('libro.nada') })] : [];
    return [
      ...(delCurso.length ? [lista(delCurso)] : []),
      ...(otras.length ? [el('h2', { textContent: t('libro.diccionario') }), el('p', { className: 'gris', textContent: t('libro.delDiccionario') }), listaDiccionario(otras.slice(0, HALLADAS))] : []),
      ...(otras.length > HALLADAS ? [el('p', { className: 'gris', textContent: t('libro.hayMas') })] : []),
      ...(ejemplos.length ? [el('h2', { textContent: t('libro.ejemplos') }), ...ejemplos.map(fichas.ejemplo)] : []),
      ...(frases.length ? [el('h2', { textContent: t('libro.expresiones') }), ...listaExpresiones(frases, fichas.texto)] : []),
    ];
  }

  function pintar(): void {
    const consulta = campo.value.trim();
    if (consulta) {
      if (!cargado) grande().then((g) => { cargado = g; if (campo.value.trim()) pintar(); }).catch(alFallar);
      cuerpo.replaceChildren(...halladas(consulta));
    } else cuerpo.replaceChildren(...vistas[vista]());
    for (const b of barra.querySelectorAll('button')) b.ariaCurrent = !consulta && b.dataset['vista'] === vista ? 'page' : null;
  }

  for (const v of VISTAS) {
    const b = boton(t(`libro.${v}`), () => { vista = v; campo.value = ''; pintar(); });
    b.dataset['vista'] = v;
    barra.append(b);
  }
  campo.oninput = pintar;
  pintar();
  if (buscando) queueMicrotask(() => { campo.focus(); });
  return el('section', {}, el('header', { className: 'cabecera' }, el('div', { className: 'entre' }, campo, nota), barra), cuerpo);
}
