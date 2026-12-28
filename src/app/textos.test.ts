import { describe, expect, it } from 'vitest';
import { compararFrase } from '../core/frases';
import { crearTextos, largo } from '../core/textos';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const textos = crearTextos(curso);

describe('los textos y chats del curso', () => {
  it('todas sus palabras se pueden tocar, menos las que se entienden solas', () => {
    const sueltas = textos.flatMap((x) => x.frases.flatMap((f) => f.entera.trozos.filter((y) => !y.de && !y.glosa && /\p{L}/u.test(y.texto)).map((y) => y.texto)));
    expect(sueltas).toEqual(['Ah']);
  });
  it('lo que hay que escribir vale tal cual y como se escribe', () => {
    const comoSeEscribe = (pt: string): string => pt.replace(/\btô(?!\p{L})/giu, 'estou').replace(/(?<!\p{L})tá(?!\p{L})/giu, 'está').replace(/\bcê(?!\p{L})/giu, 'você').replace(/(?<!\p{L})pra(?!\p{L})/giu, 'para');
    for (const f of textos.flatMap((x) => x.frases)) {
      expect(compararFrase(f.pt, f.pt, curso.parejas).resultado, f.id).toBe('bien');
      expect(compararFrase(comoSeEscribe(f.pt), f.pt, curso.parejas).resultado, f.id).toBe('bien');
    }
  });
  it('hay textos de cada nivel y de cada tema, más largos cuanto más difíciles', () => {
    const lecturas = textos.filter((x) => x.tipo === 'texto');
    for (const tema of new Set(lecturas.map((x) => x.tema))) expect(new Set(lecturas.filter((x) => x.tema === tema).map((x) => x.nivel)), tema).toEqual(new Set([1, 2, 3]));
    const LARGO = { 1: [80, 115], 2: [130, 165], 3: [180, 220] };
    for (const x of lecturas) {
      const [menos = 0, mas = 0] = LARGO[x.nivel];
      expect(largo(x), x.id).toBeGreaterThanOrEqual(menos);
      expect(largo(x), x.id).toBeLessThanOrEqual(mas);
    }
  });
});
