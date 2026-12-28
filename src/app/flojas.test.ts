import { describe, expect, it } from 'vitest';
import { cambiosDe, empezarTanda } from '../core/contestar';
import { candidatas, cualesFlojas, crearFlojas, elegirFlojas } from '../core/flojas';
import type { Que } from '../core/elegir';
import { acertar } from '../core/estrellas';
import { crearPreguntas, type Pregunta } from '../core/preguntas';
import { crearTextos } from '../core/textos';
import type { Contenido, Estado, Respuesta } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const preguntas = crearFlojas(crearPreguntas(curso), crearTextos(curso));
const AHORA = '2027-01-10T10:00:00.000Z';
const id = (pt: string): string => curso.palabras.find((p) => p.pt === pt)?.id ?? '';
const estado = (cual: string, estrellas: Estado['estrellas'], mas: Partial<Estado> = {}): Estado =>
  ({ id: cual, estrellas, aMano: true, aciertoEnFrase: false, vistaEl: '2027-01-01T10:00:00.000Z', ...mas });
const lo = (estados: Estado[], de?: string[], cual: Que = 'flojas') => ({ preguntas, progreso: { estados, marcas: [] }, ahora: AHORA, que: cual, de });
const nunca = (): string => '';
const que = (p: Pregunta): string => (p.test ? 'test' : p.entera ? 'entera' : p.hueco ? 'hueco' : 'escribir');
const salen = (estados: Estado[], de?: string[], ultima: (p: Pregunta) => string = nunca): Pregunta[] => elegirFlojas(lo(estados, de), ultima);
/** Todas las del curso vistas con dos estrellas, y esa con las que se digan. */
const conTodas = (pt: string, n: Estado['estrellas']): Estado[] => curso.palabras.map((p) => estado(p.id, p.id === id(pt) ? n : 2));

describe('practicar lo flojo', () => {
  it('los id no chocan, porque con ellos se retoma una tanda', () => {
    expect(new Set(preguntas.map((p) => p.id)).size).toBe(preguntas.length);
  });
  it('a cada palabra lo suyo: con cero, test y escribir al final', () => {
    const sale = salen([estado(id('festa'), 0), estado(id('casa'), 1), estado('g01', 1)]);
    expect(sale.map((p) => [p.elemento, que(p)])).toEqual([[id('festa'), 'test'], [id('casa'), 'escribir'], ['g01', 'hueco'], [id('festa'), 'escribir']]);
  });
  it('con una se alterna lo que hace más que no sale', () => {
    const escrita = salen([estado(id('casa'), 1)], undefined, (p) => (que(p) === 'escribir' ? AHORA : ''));
    expect(escrita.map(que)).toEqual(['hueco']);
  });
  it('con dos, una frase entera que la lleva, y si ya salió, un hueco', () => {
    const [frase, ...mas] = salen([estado(id('festa'), 2)]);
    expect(mas).toEqual([]);
    expect(frase?.entera?.palabras.map((p) => p.id)).toContain(id('festa'));
    expect(salen([estado(id('festa'), 2)], undefined, (p) => (p.entera ? AHORA : '')).map(que)).toEqual(['hueco']);
  });
  it('de las frases que no han salido, la que lleva menos palabras flojas aparte de ella', () => {
    const estados = conTodas('festa', 2).map((e) => (e.id === id('festa') ? e : { ...e, estrellas: 3 as const }));
    const [primera] = salen(estados, [id('festa')]);
    const otras = primera?.entera?.palabras.filter((p) => p.id !== id('festa')) ?? [];
    // Se ponen flojas las suyas y elige otra.
    const [segunda] = salen(estados.map((e) => (otras.some((p) => p.id === e.id) ? { ...e, estrellas: 0 as const } : e)), [id('festa')]);
    expect(otras.length).toBeGreaterThan(0);
    expect(segunda?.id).not.toBe(primera?.id);
  });
  it('si ya han salido todas, la que hace más que no sale', () => {
    const suyas = candidatas(preguntas, [id('festa')]).filter((p) => p.entera);
    for (const vieja of suyas.slice(0, 5)) {
      const [sale] = salen(conTodas('festa', 2), [id('festa')], (p) => (p.id === vieja.id ? '2027-01-02' : '2027-01-05'));
      expect(sale?.id).toBe(vieja.id);
    }
  });
  it('también salen partes sueltas de textos y chats, y nunca lo que dice el otro', () => {
    const enteras = candidatas(preguntas, [id('festa')]).filter((p) => p.entera);
    expect(new Set(enteras.map((p) => p.ejercicio))).toEqual(new Set(['frases', 'textos', 'chats']));
    const delOtro = curso.textos.flatMap((x) => x.frases).filter((f) => f.quien === 'otro').map((f) => f.id);
    expect(preguntas.filter((p) => delOtro.includes(p.id))).toEqual([]);
  });
  it('una frase no lleva una palabra distinta del español sin ver, ni de un punto al que no se ha llegado', () => {
    for (const p of curso.palabras) {
      for (const { entera } of salen([estado(p.id, 2)])) {
        expect(entera?.palabras.filter((x) => x.id !== p.id && (x.parecido === 'distinta' || x.punto > p.punto)) ?? [], p.pt).toEqual([]);
      }
    }
  });
  it('una frase que ya va con otra de la tanda no se repite', () => {
    const sale = salen(curso.palabras.slice(0, 40).map((p) => estado(p.id, 2)));
    const enteras = sale.filter((p) => p.entera);
    expect(enteras.length).toBeGreaterThan(0);
    expect(new Set(sale.map((p) => p.id)).size).toBe(sale.length);
    // La que ya va en una frase anterior no se pide además suelta.
    const yaVa = (p: Pregunta, i: number): boolean => sale.slice(0, i).some((q) => q.entera?.palabras.some((x) => x.id === p.elemento));
    expect(sale.filter((p, i) => !p.entera && yaVa(p, i))).toEqual([]);
  });
  it.each([0, 1, 2, 3] as const)('cualquier palabra, marcada con %d, da un ejercicio con ella', (n) => {
    for (const p of curso.palabras) {
      const pedida = salen(conTodas(p.pt, n), [p.id]);
      expect(pedida.length, p.pt).toBeGreaterThan(0);
      for (const x of pedida) expect(x.elemento === p.id || x.entera?.palabras.some((y) => y.id === p.id), `${p.pt} ${x.id}`).toBe(true);
    }
    expect(cualesFlojas(lo([estado(id('casa'), n)]))).toEqual(n === 3 ? [] : [id('casa')]);
  });
  it('sin ver, primero se escribe. Verde solo sale si se pide, en frase entera', () => {
    expect(salen([], [id('casa')]).map(que)).toEqual(['escribir', 'hueco']);
    expect(salen(conTodas('festa', 3), [id('festa')]).map(que)).toEqual(['entera']);
    expect(salen([], ['g01']).length).toBeGreaterThan(1);
  });
  it('el test no mueve las estrellas, para que cuente al escribirla', () => {
    const cual = id('festa');
    const tanda = { ...empezarTanda('t', 'escribir', [`${cual}-test`, cual], AHORA), material: 'flojas' };
    const r: Respuesta = { id: 'r', dispositivo: 'd', perfil: 'p', fecha: AHORA, version: '1', ejercicio: 'memorizar', elemento: cual, es: 'x', escrito: 'x', buena: 'x', resultado: 'bien' };
    const uno = cambiosDe(r, undefined, estado(cual, 0), tanda);
    expect(uno.estados).toEqual([]);
    expect(cambiosDe({ ...r, ejercicio: 'escribir' }, undefined, estado(cual, 0), uno.tanda).estados[0]?.estrellas).toBe(1);
  });
});

describe('seguir practicando', () => {
  const seguir = (estados: Estado[]): Pregunta[] => elegirFlojas(lo(estados, undefined, 'seguir'), nunca);
  it('da a cada palabra lo de sus estrellas: escribirla con cero, y dentro de una frase con dos', () => {
    const sale = seguir([estado(id('festa'), 2), estado(id('casa'), 0)]);
    expect(sale.filter((p) => p.elemento === id('casa')).map(que)).toEqual(['escribir']);
    expect(sale.filter((p) => p.entera?.palabras.some((x) => x.id === id('festa'))).map(que)).toEqual(['entera']);
  });
  it('mete palabras nuevas, que se escriben, y ninguna gramática', () => {
    const sale = seguir([estado(id('casa'), 1), estado('g01', 1)]);
    expect(sale.map((p) => p.elemento)).not.toContain('g01');
    expect(sale.filter((p) => p.elemento !== id('casa')).map(que)).toEqual(Array.from({ length: 9 }, () => 'escribir'));
  });
  it('acertándolo todo, en 40 días hay palabras en verde', () => {
    let estados: Estado[] = [];
    const salio = new Map<string, string>();
    for (let d = 0; d < 40; d += 1) {
      const ahora = new Date(Date.parse(AHORA) + d * 864e5).toISOString();
      for (const p of elegirFlojas({ ...lo(estados, undefined, 'seguir'), ahora }, (x) => salio.get(x.id) ?? '')) {
        salio.set(p.id, ahora);
        const de = new Map(estados.map((e) => [e.id, e]));
        for (const x of p.entera?.palabras.map((w) => w.id) ?? [p.elemento]) de.set(x, acertar(x, de.get(x), ahora, p.entera ? 'frase' : p.hueco ? 'hueco' : 'escribir'));
        estados = [...de.values()];
      }
    }
    expect(estados.filter((e) => e.estrellas === 3).length).toBeGreaterThan(20);
  });
});
