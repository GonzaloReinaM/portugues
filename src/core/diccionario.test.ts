import { describe, expect, it } from 'vitest';
import { crearDiccionario } from './diccionario';
import type { Palabra, Verbo } from './tipos';

const palabra = (id: string, pt: string, es: string[], mas: Partial<Palabra> = {}): Palabra => ({
  id, pt, es, pista: '', tipo: '', genero: '', formas: [], seDice: '', parecido: '', norma: [], punto: 1, orden: 1, bloques: [],
  revision: 'sin revisar', ...mas,
});
const presente = (id: string, verbo: string, eu: string, voce: string): Verbo => ({
  id: `${id}-presente`, palabra: id, verbo, es: [], tiempo: 'presente', eu, voce, voces: `${voce}m`, nos: '-', irregular: false, punto: 1, revision: 'sin revisar',
});
const norma = (id: string, regla: string) => ({ id, regla, explicacion: '', ejemplos: [], irregulares: [], punto: 1, revision: 'sin revisar' as const });

// Los verbos van antes, para que no gane la palabra solo por el orden.
const d = crearDiccionario({
  palabras: [
    palabra('w1', 'olhar', ['mirar'], { formas: ['olha', 'olhei'] }),
    palabra('w2', 'comer', ['comer']),
    palabra('w3', 'voltar', ['volver']),
    palabra('w4', 'contar', ['contar']),
    palabra('w5', 'ser', ['ser'], { formas: ['é', 'foi'] }),
    palabra('w6', 'olho', ['ojo'], { formas: ['olho', 'olhos'], norma: ['j → lh', 'ue → o'] }),
    palabra('w7', 'como', ['como', 'cómo']),
    palabra('w8', 'volta', ['vuelta']),
    palabra('w9', 'conta', ['cuenta']),
    palabra('w10', 'desculpa', ['perdón', 'disculpa']),
  ],
  normas: [norma('n1', 'j → lh'), norma('n2', 'ch → it'), norma('n3', 'ue → o')],
  ejemplos: [{ id: 'e1', palabra: 'w5', pt: 'É aqui.', es: 'Es aquí.', hablada: '' }],
  verbos: [
    presente('w1', 'olhar', 'olho', 'olha'), presente('w2', 'comer', 'como', 'come'), presente('w3', 'voltar', 'volto', 'volta'),
    presente('w4', 'contar', 'conto', 'conta'), presente('w5', 'ser', 'sou', 'é'),
  ],
  gramatica: [],
  huecos: [], usos: [
    { id: 'u1', formas: ['no'], titulo: 'No es em + o', porque: '', pt: '', es: '', estructura: '' },
    { id: 'u2', formas: ['em', 'no', 'na'], titulo: 'Dónde está', porque: '', pt: '', es: '', estructura: '' },
  ], expresiones: [], parejas: [], plurales: [],
  equivalentes: {}, noValen: [], textos: [], construcciones: [], conjugaciones: [{
    id: 'w4-tiempos', palabra: 'w4', futuro: 'contarei|contará|contaremos|contarão', condicional: '|||', subjuntivo: 'conte|conte|contemos|contem',
    'subjuntivo-pasado': '|||', 'subjuntivo-futuro': '|||', gerundio: 'contando', participio: 'contado / volta',
  }],
});

describe('tocar una palabra', () => {
  it('de una contracción sale de qué está hecha y los usos de su preposición', () => {
    expect(d.usosDe('No').map((u) => u.id)).toEqual(['u1', 'u2']);
    expect(d.usosDe('em').map((u) => u.id)).toEqual(['u2']);
    expect(d.usosDe('olhar')).toEqual([]);
  });
  it('se reconocen los demás tiempos, y si ya era otra palabra gana la otra', () => {
    expect(['conte', 'contarão', 'contando', 'volta'].map((f) => d.palabraDe(f)?.pt)).toEqual(['contar', 'contar', 'contar', 'volta']);
    expect(d.ficha('contar')?.masTiempos.map((x) => x.tiempo)).toEqual(['futuro', 'condicional', 'subjuntivo', 'subjuntivo-pasado', 'subjuntivo-futuro', 'gerundio', 'participio']);
  });
  it.each([['olho', 'ojo', 'olhar'], ['como', 'como', 'comer'], ['volta', 'vuelta', 'voltar'], ['conta', 'cuenta', 'contar']])(
    '%s abre lo suyo y desde ahí se llega al verbo', (forma, es, verbo) => {
      expect(d.ficha(forma)?.es[0]).toBe(es);
      expect(d.ficha(forma)?.formaDe.map((p) => p.pt)).toEqual([verbo]);
    });
  it('una forma sin ficha propia abre la de su palabra', () => {
    expect(d.ficha('Olhei')?.pt).toBe('olhar');
    expect(d.ficha('Sou')?.pt).toBe('ser');
    expect(d.ficha('olhos')?.formaDe.map((p) => p.pt)).toEqual(['olhar']);
    expect(d.ficha('nada')).toBeUndefined();
  });
  it('un verbo lleva sus frases y sus formas, y todas sus normas una palabra', () => {
    const ser = d.ficha('ser');
    expect([ser?.ejemplos.length, ser?.tiempos.map((v) => v.eu), ser?.formaDe]).toEqual([1, ['sou'], []]);
    expect(d.ficha('olho')?.normas.map((n) => n.id)).toEqual(['n1', 'n3']);
  });
});

describe('buscar', () => {
  const pt = (q: string) => d.buscar(q).map((p) => p.pt);
  it('un verbo sale una sola vez', () => {
    expect(pt('ser')).toEqual(['ser']);
    expect(pt('sou')).toEqual(['ser']);
  });
  it('en los dos idiomas, sin tildes y con cualquiera de las traducciones', () => {
    expect(pt('disculpa')).toEqual(['desculpa']);
    expect(pt('perdon')).toEqual(['desculpa']);
    expect(pt('DESC')).toEqual(['desculpa']);
    expect(pt(' ')).toEqual([]);
  });
});
