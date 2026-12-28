import { describe, expect, it } from 'vitest';
import { compararFrase } from '../core/frases';
import { crearTextos } from '../core/textos';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const textos = crearTextos(curso);

describe('los textos y chats del curso', () => {
  it('todas sus palabras se pueden tocar, menos las que se entienden solas', () => {
    const sueltas = textos.flatMap((x) => x.frases.flatMap((f) => f.entera.trozos.filter((y) => !y.de && /\p{L}/u.test(y.texto)).map((y) => y.texto)));
    expect(sueltas).toEqual(['Ah']);
  });
  it('lo que hay que escribir vale tal cual y como se escribe', () => {
    const comoSeEscribe = (pt: string): string => pt.replace(/\btô(?!\p{L})/giu, 'estou').replace(/(?<!\p{L})tá(?!\p{L})/giu, 'está').replace(/\bcê(?!\p{L})/giu, 'você').replace(/\bpra\b/giu, 'para');
    for (const f of textos.flatMap((x) => x.frases)) {
      expect(compararFrase(f.pt, f.pt, curso.parejas).resultado, f.id).toBe('bien');
      expect(compararFrase(comoSeEscribe(f.pt), f.pt, curso.parejas).resultado, f.id).toBe('bien');
    }
  });
  it('un texto empieza por una frase muy corta', () => {
    for (const { titulo, frases } of textos.filter((x) => x.tipo === 'texto')) {
      const largos = frases.map((f) => f.pt.split(' ').length);
      expect(largos[0], titulo).toBeLessThanOrEqual(5);
      expect(largos.at(-1), titulo).toBe(Math.max(...largos));
    }
  });
});
