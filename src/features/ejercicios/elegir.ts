import { NIVELES } from '../../core/elegir';
import { cuantasHay, type Filtro, type Modo, type Pregunta } from '../../core/preguntas';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

/** Los que se eligen aquí. Normas, textos y chats tienen su propia lista. */
const MODOS = ['escribir', 'memorizar', 'frases', 'gramatica'] as const;

export interface Eleccion extends Filtro {
  modo: Exclude<Modo, 'normas'>;
}

/** Con una lista vacía da igual cuál. Tocar una la pone o la quita. */
const alternar = <T>(lista: readonly T[], x: T): T[] => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x]);

/** Qué ejercicio, de qué puntos y con qué estrellas. Dice cuántas hay antes de empezar. */
export async function pantallaElegir(
  preguntas: Record<Modo, Pregunta[]>, inicial: Eleccion, almacen: Almacen, nota: HTMLElement, empezar: (e: Eleccion) => void,
): Promise<HTMLElement> {
  const estados = await almacen.estados();
  const puntos = [...new Set(MODOS.flatMap((m) => preguntas[m].map((p) => p.punto)))].sort((a, b) => a - b);
  let eleccion = inicial;
  const cuerpo = el('div');

  const opcion = (texto: string, puesta: boolean, cambio: Partial<Eleccion>): HTMLButtonElement => {
    const b = boton(texto, () => { eleccion = { ...eleccion, ...cambio }; pintar(); });
    b.ariaPressed = String(puesta);
    return b;
  };
  const grupo = (titulo: string, ...botones: Node[]): Node[] => [
    el('h2', { textContent: titulo }), el('div', { className: 'elegir', role: 'group', ariaLabel: titulo }, ...botones)];

  function pintar(): void {
    const { modo, puntos: de, niveles, forma } = eleccion;
    // Lo de las frases solo cuenta en ellas.
    const pedida: Eleccion = { modo, puntos: de, niveles, ...(modo === 'frases' && { forma }) };
    const n = cuantasHay(preguntas[modo], pedida, { estados }, new Date().toISOString());
    const ok = boton(n ? t('elegir.empezar', { n }) : t('libro.vacio'), () => { empezar(pedida); }, 'uno');
    ok.disabled = !n;
    cuerpo.replaceChildren(
      ...grupo(t('elegir.ejercicio'), ...MODOS.map((m) => opcion(t(`modo.${m}`), m === modo, { modo: m }))),
      ...(modo === 'frases' ? grupo(t('elegir.forma'), opcion(t('elegir.todas'), !forma, { forma: undefined }),
        ...(['hueco', 'entera'] as const).map((f) => opcion(t(`elegir.${f}`), f === forma, { forma: f }))) : []),
      ...grupo(t('elegir.punto'), opcion(t('elegir.todo'), !de.length, { puntos: [] }),
        ...puntos.map((p) => opcion(t('libro.punto', { n: p }), de.includes(p), { puntos: alternar(de, p) }))),
      ...grupo(t('elegir.niveles'), opcion(t('elegir.todas'), !niveles.length, { niveles: [] }),
        ...NIVELES.map((x) => opcion(t(`estrellas.${x === 'nueva' ? 'ninguna' : x}`), niveles.includes(x), { niveles: alternar(niveles, x) }))),
      el('div', { className: 'pie' }, ok));
  }
  pintar();
  return el('section', {},
    el('header', { className: 'cabecera' }, el('div', { className: 'entre' }, el('h1', { textContent: t('elegir.titulo') }), nota)),
    cuerpo);
}
