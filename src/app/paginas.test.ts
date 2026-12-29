import { describe, expect, it } from 'vitest';
import { crearDetector, corregirPregunta } from '../core/detectar';
import { crearDiccionario } from '../core/diccionario';
import { crearFlojas, elegirFlojas, losQueFaltan } from '../core/flojas';
import { crearPreguntas } from '../core/preguntas';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const sueltas = crearPreguntas(curso);
const preguntas = crearFlojas(sueltas, []);
const diccionario = crearDiccionario(curso);
const detectar = crearDetector(curso, diccionario);
const deLaPagina = (id: string) => preguntas.filter((p) => p.elemento === id);
const alPracticar = (id: string, salieron: readonly string[] = []) =>
  elegirFlojas({ preguntas, progreso: { estados: [], marcas: [] }, ahora: '2027-01-10T12:00:00.000Z', que: 'flojas', de: [id] }, (p) => (salieron.includes(p.id) ? '2027-01-09' : ''));

describe('practicar una página de gramática', () => {
  const primeras = curso.gramatica.filter((g) => g.punto <= 3);

  it('las de los tres primeros puntos tienen 35 huecos o más, y cada uno dice por qué', () => {
    expect(primeras.length).toBeGreaterThanOrEqual(21);
    expect(primeras.filter((g) => deLaPagina(g.id).length < 35).map((g) => g.titulo)).toEqual([]);
    expect(sueltas.gramatica.filter((p) => 'titulo' in p.de && !p.porque).map((p) => p.id)).toEqual([]);
  });

  it('primero salen cinco, cada uno por un motivo distinto, y después todos los demás sin repetir', () => {
    for (const { id } of primeras) {
      const cinco = alPracticar(id);
      expect(cinco, id).toHaveLength(5);
      expect(new Set(cinco.map((p) => p.porque)).size, id).toBe(Math.min(5, new Set(deLaPagina(id).map((p) => p.porque)).size));
      const cola = cinco.map((p) => p.id);
      const demas = losQueFaltan(preguntas, cola, new Set(cola)).map((p) => p.id);
      expect([...cola, ...demas].toSorted(), id).toEqual(deLaPagina(id).map((p) => p.id).toSorted());
      expect(losQueFaltan(preguntas, demas, new Set([...cola, ...demas]))).toEqual([]);
    }
  });

  it('otro día empieza por los que no han salido', () => {
    const cinco = alPracticar('g01').map((p) => p.id);
    expect(alPracticar('g01', cinco).filter((p) => cinco.includes(p.id))).toEqual([]);
    const casiTodos = deLaPagina('g01').slice(2).map((p) => p.id);
    expect(alPracticar('g01', casiTodos).map((p) => casiTodos.includes(p.id))).toEqual([false, false, true, true, true]);
  });

  it('una tanda de palabras o de varias páginas no se sigue así', () => {
    const [a, b] = [deLaPagina('g01')[0]?.id ?? '', deLaPagina('g02')[0]?.id ?? ''];
    expect(losQueFaltan(preguntas, [a, b], new Set())).toEqual([]);
    expect(losQueFaltan(preguntas, [curso.palabras[0]?.id ?? ''], new Set())).toEqual([]);
  });

  it('lo que también vale se da por bueno', () => {
    const con = curso.huecos.filter((h) => h.tambien.length);
    expect(con.length).toBeGreaterThan(50);
    for (const { id, tambien } of con) {
      const p = sueltas.gramatica.find((x) => x.id === id);
      for (const otra of tambien) expect(p && corregirPregunta(detectar, [], otra, p).resultado, `${id} ${otra}`).not.toBe('mal');
    }
    const casa = sueltas.gramatica.find((p) => p.hueco?.join('___') === 'Eu vou ___ casa agora.');
    expect(casa && [corregirPregunta(detectar, [], 'pra', casa).resultado, corregirPregunta(detectar, [], 'a', casa).resultado]).toEqual(['bien', 'mal']);
  });
});

describe('cómo se usa', () => {
  it('ninguna contracción ni preposición se queda en la traducción', () => {
    const palabras = 'de do da dos das em no na nos nas ao à às pelo pela para pra pro por com o a os as um uma que me te mim comigo dele dela deles delas seu sua'.split(' ');
    expect(palabras.filter((x) => !diccionario.usosDe(x).length)).toEqual([]);
    expect(diccionario.usosDe('no')[0]?.titulo).toBe('No es em + o');
  });

  it('la frase de cada uso lleva la palabra, o una forma suya', () => {
    const sin = curso.usos.filter((u) => {
      const formas = new Set(u.formas.flatMap((f) => [f, ...(f.includes(' ') ? diccionario.ficha(f)?.formas ?? [] : []), ...(diccionario.ficha(f)?.tiempos.flatMap((v) => [v.eu, v.voce, v.nos, v.voces]) ?? [])]));
      return ![...formas].some((f) => f && ` ${u.pt.toLowerCase().replace(/[^\p{L} ]/gu, '')} `.includes(` ${f} `));
    });
    expect(sin.map((u) => u.id)).toEqual([]);
  });
});
