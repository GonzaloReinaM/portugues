import type { Diccionario } from '../../core/diccionario';
import type { Contenido, Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { listaFichas, paginaGramatica, paginaVerbo } from './listas';

const VISTAS = ['puntos', 'gramatica', 'verbos', 'vocabulario'] as const;
type Vista = (typeof VISTAS)[number];

export function pantallaLibro(contenido: Contenido, diccionario: Diccionario, fichas: Fichas): HTMLElement {
  const cuerpo = el('div');
  const barra = el('div', { className: 'vistas' });
  const campo = el('input', { type: 'search', ariaLabel: t('libro.buscar'), placeholder: t('libro.buscar'), autocomplete: 'off' });
  let vista: Vista = 'puntos';

  const porNombre = (l: Palabra[]) => l.toSorted((a, b) => a.pt.localeCompare(b.pt, 'pt'));
  const vocabulario = () => porNombre(contenido.palabras);

  const vistas: Record<Vista, () => Node[]> = {
    puntos: () => [...new Set(contenido.palabras.map((p) => p.punto))].sort((a, b) => a - b).flatMap((n) => [
      el('h2', { textContent: t('libro.punto', { n }) }),
      ...contenido.gramatica.filter((g) => g.punto === n).map((g) => paginaGramatica(g, fichas)),
      ...contenido.verbos.filter((v) => v.punto === n).map(paginaVerbo),
      listaFichas(vocabulario().filter((f) => f.punto === n), fichas),
    ]),
    gramatica: () => contenido.gramatica.map((g) => paginaGramatica(g, fichas)),
    verbos: () => contenido.verbos.map(paginaVerbo),
    vocabulario: () => [el('p', { className: 'gris', textContent: t('libro.sinRevisar') }), listaFichas(vocabulario(), fichas)],
  };

  function pintar(): void {
    const consulta = campo.value.trim();
    if (consulta) {
      const halladas = diccionario.buscar(consulta);
      cuerpo.replaceChildren(halladas.length ? listaFichas(halladas, fichas) : el('p', { className: 'gris', textContent: t('libro.nada') }));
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
  return el('section', {}, barra, campo, cuerpo);
}
