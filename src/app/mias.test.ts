import { expect, it } from 'vitest';
import { crearFlojas, elegirFlojas } from '../core/flojas';
import { crearMias } from '../core/mias';
import { crearPreguntas } from '../core/preguntas';
import { crearTextos } from '../core/textos';
import type { Contenido, Estado } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const textos = crearTextos(curso);
const mias = crearMias(textos);
const preguntas = crearFlojas(crearPreguntas(curso), textos, mias);
const estado = (id: string, estrellas: Estado['estrellas']): Estado => ({ id, estrellas, aMano: true, aciertoEnFrase: false });
const tanda = (que: 'seguir' | 'flojas', ...estados: Estado[]) =>
  elegirFlojas({ preguntas, progreso: { estados, marcas: [] }, ahora: '2027-01-10T12:00:00.000Z', que }, () => '');

it('hay cientos de palabras de los textos para guardar, y casi todas con una frase corta que las lleva', () => {
  const sueltas = mias.filter((p) => !p.hueco);
  expect(sueltas.length).toBeGreaterThan(300);
  expect(sueltas.every((p) => p.palabra.es.length > 0 && !curso.palabras.some((x) => x.pt === p.palabra.pt))).toBe(true);
  const conFrase = new Set(mias.filter((p) => p.hueco).map((p) => p.elemento));
  expect(conFrase.size / sueltas.length).toBeGreaterThan(0.8);
  expect(mias.filter((p) => p.hueco && (p.hueco.length !== 2 || !p.palabra.es[0]))).toEqual([]);
});

it('sin guardar no sale nunca, y guardada sale entre las que siguen y en las flojas', () => {
  const [barulho = ''] = mias.filter((p) => p.palabra.pt === 'barulho').map((p) => p.elemento);
  expect(barulho).toBe('mia-barulho');
  expect(tanda('seguir').some((p) => p.elemento.startsWith('mia-'))).toBe(false);
  expect(tanda('seguir', estado(barulho, 0)).map((p) => p.elemento)).toContain(barulho);
  // De las flojas, con cero va el test y al final se escribe. Con dos, en su frase.
  expect(tanda('flojas', estado(barulho, 0)).map((p) => p.id)).toEqual(['mia-barulho-test', 'mia-barulho']);
  expect(tanda('flojas', estado(barulho, 2)).map((p) => p.hueco?.length)).toEqual([2]);
});

it('los huecos del pasado van en su punto y no en el de la palabra', () => {
  const { gramatica } = crearPreguntas(curso);
  const puntos = (tiempo: string) => [...new Set(gramatica.filter((p) => p.elemento.endsWith(`-${tiempo}`)).map((p) => p.punto))];
  expect(puntos('pasado')).toEqual([3]);
  expect(puntos('imperfecto')).toEqual([4]);
});
