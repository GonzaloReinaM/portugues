// Con el curso de verdad: que cada hueco se pueda contestar y que no se cuele uno roto.
import { describe, expect, it } from 'vitest';
import { corregirPregunta, crearDetector } from '../core/detectar';
import { crearDiccionario } from '../core/diccionario';
import { compararFrase, crearEnteras } from '../core/frases';
import { enGrupo, resultadoDeNorma } from '../core/normas';
import { conEstrellas, crearPreguntas, deFrases, enLista, laMasAntigua, opciones, partir, tocan, tocanDeNormas } from '../core/preguntas';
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
  const huecos = [...preguntas.frases.filter((p) => p.hueco), ...preguntas.gramatica];
  it('casi todas las frases dan un hueco, y todos los de gramática salen', () => {
    expect(preguntas.frases.filter((p) => p.hueco).length).toBeGreaterThan(curso.ejemplos.length * 0.95);
    expect(preguntas.gramatica).toHaveLength(curso.huecos.length);
  });
  it('la respuesta que falta es buena, y la frase no la enseña en otro sitio', () => {
    for (const { id, palabra, hueco = [] } of huecos) {
      expect(detectar(palabra.pt, palabra).que, id).toBe('buena');
      expect(hueco.length, id).toBeGreaterThan(1);
    }
    for (const { id, palabra, hueco = [] } of preguntas.frases.filter((p) => p.hueco)) {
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

it('la pista del hueco no sale en la frase ya corregida', () => {
  const conPista = preguntas.gramatica.filter((p) => p.hueco?.at(-1)?.includes('('));
  expect(conPista.length).toBeGreaterThan(5);
  for (const p of conPista) expect(enLista(p).pt).not.toContain('(');
});

it('al rellenar el hueco sale la frase tal como está en el curso', () => {
  for (const e of curso.ejemplos) {
    const p = preguntas.frases.find((x) => x.id === e.id);
    // *Deus* va con mayúscula en la frase, y la palabra no.
    if (p) expect(enLista(p).pt.toLowerCase()).toBe(e.pt.toLowerCase());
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

describe('las frases enteras', () => {
  const enteras = preguntas.frases.filter((p) => p.entera);
  it('hay setenta o más, y todo trozo lleva a una palabra o a una página', () => {
    expect(enteras.length).toBeGreaterThanOrEqual(70);
    for (const { id, entera, palabra } of enteras) {
      expect(entera?.trozos.map((x) => x.texto).join(''), id).toBe(palabra.pt);
      for (const { texto, de } of entera?.trozos ?? []) expect(/[\p{L}\d]/u.test(texto), `${id}: ${texto}`).toBe(de !== undefined);
      // La buena, tal cual y como se habla, siempre vale.
      expect(compararFrase(palabra.pt, palabra.pt, curso.parejas).resultado, id).toBe('bien');
    }
  });
  it('no tiene estrellas propias', () => { expect(enteras.some(conEstrellas)).toBe(false); });
  it('lo que el material da como forma hablada también vale', () => {
    const habladas = curso.ejemplos.filter((e) => e.hablada && enteras.some((p) => p.id === `${e.id}-entera`));
    expect(habladas.length).toBeGreaterThan(20);
    expect(habladas.filter((e) => !enteras.find((p) => p.id === `${e.id}-entera`)?.otras?.includes(e.hablada))).toEqual([]);
    // Casi todas valen ya al comparar: lo que cambia es *tá*, *cê* o *pra*.
    const fallan = habladas.filter((e) => compararFrase(e.hablada, e.pt, curso.parejas).resultado === 'mal').map((e) => `${e.pt} | ${e.hablada}`);
    expect(fallan).toEqual(['— A gente vai ao bar hoje? — Vamos, sim! | — A gente vai no bar hoje? — Vamo, sim!', 'Preciso ir ao banco antes do almoço. | Preciso ir no banco antes do almoço.', 'A gente foi à praia no domingo. | A gente foi na praia no domingo.', 'Milhares de pessoas foram à praia ontem. | Milhares de pessoas foram na praia ontem.']);
  });
  it('la entera sale desde dos estrellas, y nunca con una distinta sin ver', () => {
    const p = enteras.find((x) => x.entera?.palabras.some((w) => w.parecido === 'distinta' && w.id !== x.elemento));
    if (!p?.entera) throw new Error('falta');
    const suyas = preguntas.frases.filter((x) => x.elemento === p.elemento);
    const todas = new Set(p.entera.palabras.map((w) => w.id));
    expect(deFrases(suyas, 2, todas)).toContain(p);
    expect(deFrases(suyas, 1, todas).every((x) => x.hueco)).toBe(true);
    expect(deFrases(suyas, 3, new Set([p.elemento]))).not.toContain(p);
  });
});

describe('las normas', () => {
  const { normas } = preguntas;
  const de = (id: string) => {
    const p = normas.find((x) => x.id === id);
    if (!p?.deNorma) throw new Error(`falta ${id}`);
    return { ...p, deNorma: p.deNorma };
  };
  const grupo = (cual: string, como?: string) => normas.filter(({ deNorma: d }) => d && enGrupo(d, cual) && (!como || d.como === como));

  it('cada norma lleva cinco o más que la siguen y siete o más que no, en las dos direcciones, y todas se pueden contestar', () => {
    for (const n of ['n01', 'n02', 'n03', 'n04', 'n05']) {
      for (const como of ['palabra', 'espanol']) {
        expect(grupo(n, como).length, n).toBeGreaterThanOrEqual(5);
        expect(grupo(`${n}-irregulares`, como).length, n).toBeGreaterThanOrEqual(7);
      }
    }
    for (const p of normas) {
      for (const pt of [p.palabra.pt, ...(p.otras ?? [])]) expect(corregirPregunta(detectar, [], pt, p).que, `${p.id}: ${pt}`).toBe('buena');
      // La norma se reconoce en todas las que la siguen.
      if (p.deNorma && !p.deNorma.irregular) expect(resultadoDeNorma(p.palabra.pt, false, p.deNorma), p.palabra.pt).toBe('bien');
    }
    const sueltas = normas.filter((p) => p.deNorma?.como !== 'frase');
    expect(new Set(sueltas.map((p) => p.id)).size).toBe(sueltas.length);
  });
  it('mezcladas no lleva irregulares ni frases, y todo sí', () => {
    expect(grupo('mezcladas').some((p) => p.deNorma?.irregular)).toBe(false);
    expect(grupo('mezcladas', 'frase')).toEqual([]);
    expect(grupo('todo')).toHaveLength(normas.length);
    expect(grupo('todo', 'frase').length).toBeGreaterThan(20);
    for (const p of grupo('todo', 'frase')) expect(p.hueco?.length, p.id).toBeGreaterThan(1);
  });
  it.each([
    ['n03-atención', 'atenção', true, 'bien'], ['n03-atención', 'atinção', false, 'bien'], ['n03-atención', 'atinçao', false, 'bien'],
    ['n03-atención', 'atención', false, 'mal'], ['n03-atención', 'atencao', false, 'mal'], ['n03-atención', '', false, 'mal'],
    ['n01-puerta', 'porda', false, 'bien'], ['n01-puerta', 'puerda', false, 'mal'], ['n01-puerta', 'puerto', false, 'mal'],
    ['n03-lección', 'leção', false, 'mal'], ['n03-lección', 'lizón', false, undefined], ['n03-lección', 'lição', true, 'bien'],
    ['n02-yo siento', 'eu sento', false, 'mal'], ['n02-yo siento', 'eu sintu', false, undefined],
    ['n01-puerta-es', 'puerda', false, 'bien'], ['n01-puerta-es', 'porta', false, 'mal'], ['n03-lección-es', 'lición', false, 'mal'],
    ['n04-libertad-es', 'libirtad', false, 'bien'], ['n04-libertad-es', 'liberdade', false, 'mal'],
  ])('%s con «%s»', (id, escribe, acertada, norma) => {
    expect(resultadoDeNorma(escribe, acertada, de(id).deNorma)).toBe(norma);
  });
  it.each([
    ['n01-puerta-es', 'puerta', 'buena'], ['n01-puerta-es', 'Puerta ', 'buena'], ['n03-atención-es', 'atencion', 'buena'], ['n05-derecho-es', 'derecha', 'buena'],
    ['n05-hecho (dato)-es', 'hecho', 'buena'], ['n05-ducha / baño-es', 'baño', 'buena'],
    ['n01-puerta-es', 'puerda', 'mal-escrita'], ['n01-puerta-es', 'ventana', 'nada'], ['n01-puerta-es', '', 'vacio'],
  ])('al español, %s con «%s» es %s', (id, escribe, que) => {
    expect(corregirPregunta(detectar, [], escribe, de(id)).que).toBe(que);
  });
  it('lo que se dio por bueno al español vale solo en esa', () => {
    const vale = { id: 'v', fecha: '', elemento: 'n01-puerta-es', escrito: 'portón' };
    expect(corregirPregunta(detectar, [vale], 'portón', de('n01-puerta-es')).resultado).toBe('bien');
    expect(corregirPregunta(detectar, [vale], 'portón', de('n01-puente-es')).resultado).toBe('mal');
  });
  it('en una lista va delante el portugués, se pregunte como se pregunte', () => {
    for (const id of ['n01-puerta', 'n01-puerta-es']) expect(enLista(de(id))).toEqual({ pt: 'porta', es: 'puerta' });
  });
  it('solo llevan estrellas las del curso escritas en portugués', () => {
    expect(conEstrellas(de('n01-puerta'))).toBe(true);
    expect(conEstrellas(de('n01-puerta-es'))).toBe(false);
    expect(conEstrellas(de('n03-lección'))).toBe(false);
  });
  it('salen primero las falladas y después las que hace más que no salen, y de cada pareja una', () => {
    const r = (resultado: string, fecha: string) => ({ resultado, fecha }) as Respuesta;
    const n01 = grupo('n01', 'palabra');
    const vueltas = grupo('n01', 'espanol');
    const ultimas = new Map([[n01[0], r('bien', '2027-01-03')], [n01[1], r('bien', '2027-01-01')], [n01[2], r('mal', '2027-01-04')], [vueltas[3], r('mal', '2027-01-02')]]);
    const orden = tocanDeNormas(normas.map((pregunta) => ({ pregunta, ultima: ultimas.get(pregunta) })), 'n01');
    expect(orden).toHaveLength(n01.length);
    expect(new Set(orden.map((p) => p.deNorma?.par)).size).toBe(n01.length);
    expect(orden.slice(0, 2)).toEqual(expect.arrayContaining([n01[2], vueltas[3]]));
    // De esas dos ya salió una dirección, así que toca la otra.
    expect(orden).toEqual(expect.arrayContaining([vueltas[0], vueltas[1]]));
  });
});

it.each([['vem', 'Eles vêm hoje.'], ['tem', 'Eles têm fome.']])('*%s* y su plural solo cambian en la tilde, y no valen el uno por el otro', (una, frase) => {
  expect(compararFrase(`eles ${una} ${frase.split(' ')[2] ?? ''}`, frase, curso.parejas).resultado).toBe('mal');
});

it('*a* es el artículo o la preposición según lo que venga detrás, y en «a gente» va entera', () => {
  const de = (pt: string): (string | undefined)[] => (crearEnteras(curso)(pt)?.trozos ?? []).flatMap(({ texto, de: suya }) => (/^(?:a|gente)$/i.test(texto) ? [suya && 'pt' in suya ? suya.pt : undefined] : []));
  expect(de('A casa é boa.')).toEqual(['o']);
  expect(de('Vou a pé.')).toEqual(['a']);
  expect(de('Começo a comer.')).toEqual(['a']);
  expect(de('A gente come.')).toEqual(['gente', 'gente']);
});

it('cada palabra del punto 1 se practica en dos frases o más', () => {
  const solas = curso.palabras.filter((p) => p.punto === 1 && preguntas.frases.filter((x) => x.elemento === p.id && x.hueco).length < 2);
  expect(solas.map((p) => p.pt)).toEqual([]);
});
