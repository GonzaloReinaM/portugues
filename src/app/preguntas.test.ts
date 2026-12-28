// Con el curso de verdad: que cada hueco se pueda contestar y que no se cuele uno roto.
import { describe, expect, it } from 'vitest';
import { crearDetector } from '../core/detectar';
import { crearDiccionario } from '../core/diccionario';
import { crearPreguntas, enLista, laMasAntigua, opciones, partir, tocan } from '../core/preguntas';
import type { Contenido, Estado, Respuesta } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const preguntas = crearPreguntas(curso);
const detectar = crearDetector(curso, crearDiccionario(curso));
const AHORA = '2027-01-05T10:00:00.000Z';
const visto = (id: string): Estado => ({ id, estrellas: 1, aMano: false, aciertoEnFrase: false });

describe('partir una frase', () => {
  it.each([
    ['A porta está aberta', ['porta', 'portas'], ['A ', ' está aberta'], 'porta'],
    ['Amor, vamos?', ['amor'], ['', ', vamos?'], 'amor'],
    ['Eu gosto de você porque você é você', ['você'], ['Eu gosto de ', ' porque ', ' é ', ''], 'você'],
    ['A gente vai', ['a gente'], ['', ' vai'], 'a gente'],
    ['O avô e a avó', ['avó'], ['O avô e a ', ''], 'avó'],
  ])('%s', (frase, formas, trozos, falta) => {
    expect(partir(frase, formas)).toEqual({ trozos, falta });
  });
  it('no corta dentro de otra palabra', () => {
    expect(partir('Os amigos', ['amigo'])).toBeUndefined();
    expect(partir('O irmão está aqui', ['o'])).toEqual({ trozos: ['', ' irmão está aqui'], falta: 'o' });
  });
});

describe('los huecos del curso', () => {
  const huecos = [...preguntas.frases, ...preguntas.gramatica];
  it('casi todas las frases dan un hueco, y todos los de gramática salen', () => {
    expect(preguntas.frases.length).toBeGreaterThan(curso.ejemplos.length * 0.95);
    expect(preguntas.gramatica).toHaveLength(curso.huecos.length);
  });
  it('la respuesta que falta es buena, y la frase no la enseña en otro sitio', () => {
    for (const { id, palabra, hueco = [] } of huecos) {
      expect(detectar(palabra.pt, palabra).que, id).toBe('buena');
      expect(hueco.length, id).toBeGreaterThan(1);
    }
    for (const { id, palabra, hueco = [] } of preguntas.frases) {
      const sueltas = hueco.join(' ').toLowerCase().match(/\p{L}+/gu);
      expect(sueltas ?? [], id).not.toContain(palabra.pt);
    }
  });
  it('en un hueco no vale otra palabra que solo comparta traducción, ni el singular por el plural', () => {
    const p = preguntas.gramatica.find((x) => x.palabra.pt === 'Vocês');
    if (!p) throw new Error('falta');
    expect(detectar('você', p.palabra).resultado).toBe('mal');
    expect(enLista(p).pt).toMatch(/^Vocês /);
    const porta = preguntas.frases.find((x) => x.palabra.pt === 'porta');
    expect(porta && detectar('portas', porta.palabra).resultado).toBe('mal');
  });
});

it('al rellenar el hueco sale la frase tal como está en el curso', () => {
  for (const e of curso.ejemplos) {
    const p = preguntas.frases.find((x) => x.id === e.id);
    if (p) expect(enLista(p).pt).toBe(e.pt);
  }
});

describe('qué toca', () => {
  it('los huecos de palabras solo llevan las ya vistas', () => {
    expect(tocan('frases', 'seguir', preguntas.frases, { estados: [], marcas: [] }, AHORA)).toEqual([]);
    const [a, b] = curso.palabras;
    const estados = [visto(a?.id ?? ''), visto(b?.id ?? '')];
    expect(tocan('frases', 'seguir', preguntas.frases, { estados, marcas: [] }, AHORA).toSorted()).toEqual(estados.map((e) => e.id).toSorted());
  });
  it('Memorizar lleva nuevas y, cuando se acaban, flojas', () => {
    const estados = curso.palabras.slice(0, 5).map((p) => visto(p.id));
    const van = tocan('memorizar', 'seguir', preguntas.memorizar, { estados, marcas: [] }, AHORA);
    expect(van).toHaveLength(10);
    expect(van.some((id) => estados.some((e) => e.id === id))).toBe(false);
    const todas = curso.palabras.map((p) => visto(p.id));
    expect(tocan('memorizar', 'seguir', preguntas.memorizar, { estados: todas, marcas: [] }, AHORA)).toHaveLength(10);
  });
  it('de una estructura sale el hueco que hace más que no sale', () => {
    const suyos = preguntas.gramatica.filter((p) => p.elemento === 'g01');
    const r = (i: number, fecha: string) => ({ elemento: 'g01', frase: suyos[i]?.id, fecha }) as Respuesta;
    expect(laMasAntigua(suyos, [])?.id).toBe(suyos[0]?.id);
    expect(laMasAntigua(suyos, suyos.map((_, i) => r(i, i === 3 ? '2027-01-01' : '2027-01-02')).toReversed())?.id).toBe(suyos[3]?.id);
  });
});

it('el test de 4 lleva la buena una vez y ninguna otra que también valga', () => {
  for (const p of curso.palabras) {
    const cuatro = opciones(p, curso.palabras);
    expect(new Set(cuatro.map((x) => x.id)).size).toBe(4);
    expect(cuatro.filter((x) => x.es.some((es) => p.es.includes(es))).map((x) => x.id)).toEqual([p.id]);
    for (const otra of cuatro) if (otra !== p) expect(detectar(otra.pt, p).resultado, `${otra.pt} por ${p.pt}`).toBe('mal');
  }
});
