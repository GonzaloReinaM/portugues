import { describe, expect, it } from 'vitest';
import { crearGrande } from '../core/buscar';
import { crearDiccionario } from '../core/diccionario';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';
import delBuscador from '../generado/diccionario.json';

const curso = generado as Contenido;
const diccionario = crearDiccionario(curso);
const grande = crearGrande(delBuscador);
const buscar = (q: string): string[] => [...diccionario.buscar(q, grande.lemas(q)), ...grande.buscar(q)].map((p) => p.pt);

describe('buscar en el curso y en el diccionario', () => {
  it.each([
    // En español, con sus formas.
    ['disculpa', 'desculpa'], ['perdon', 'desculpa'], ['gracias', 'obrigado'], ['agua', 'água'], ['tengo', 'ter'], ['quiero', 'querer'], ['noches', 'noite'],
    ['comió', 'comer'], ['hablo', 'falar'], ['bonitas', 'bonito'], ['cuchillo', 'faca'], ['autobús', 'ônibus'], ['jamón', 'presunto'], ['jalar', 'puxar'],
    ['llamo', 'ligar'], ['Zapato', 'sapato'], ['vecinos', 'vizinho'], ['paraguas', 'guarda-chuva'],
    // En portugués, con sus formas.
    ['amigos', 'amigo'], ['fui', 'ir'], ['sou', 'ser'], ['coracao', 'coração'], ['obrigada', 'obrigado'], ['puxe', 'puxar'], ['geladeira', 'geladeira'],
    ['onibus', 'ônibus'], ['sorvetes', 'sorvete'], ['brincando', 'brincar'], ['boa noite', 'boa noite'], ['cadeiras', 'cadeira'],
  ])('%s encuentra %s entre las tres primeras', (q, pt) => { expect(buscar(q).slice(0, 3)).toContain(pt); });

  it('nada sale dos veces, y lo que no existe no sale', () => {
    const delCurso = new Set(curso.palabras.map((p) => p.pt));
    expect(delBuscador.entradas.filter((e) => delCurso.has(e.pt))).toEqual([]);
    expect(delBuscador.entradas.length + curso.palabras.length).toBeGreaterThan(5000);
    expect(buscar('xyzxyz')).toEqual([]);
    expect(buscar(' ')).toEqual([]);
  });
});
