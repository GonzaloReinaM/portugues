import { expect, it } from 'vitest';
import { crearGrande } from './buscar';

const g = crearGrande({
  entradas: [
    { pt: 'casaco', es: ['abrigo'], formas: ['casacos'] }, { pt: 'casa', es: ['casa'], formas: ['casas'] },
    { pt: 'casar', es: ['casarse'], formas: ['caso'] }, { pt: 'ligar', es: ['llamar (por teléfono)', 'encender'], formas: ['ligo'] },
    { pt: 'ir', es: ['ir'], formas: [] }, { pt: 'ser', es: ['ser'], formas: [] },
  ],
  formas: { llamar: ['llamo'], casa: ['casas'], encender: ['enciendo'], ir: ['fui'], ser: ['fui'] },
});
const pt = (q: string): string[] => g.buscar(q).map((e) => e.pt);

it('primero la que es justo esa, después las que empiezan así', () => {
  expect(pt('casa')).toEqual(['casa', 'casaco', 'casar']);
  expect(pt('CASÁ')).toEqual(['casa', 'casaco', 'casar']);
});
it('encuentra por las formas de los dos idiomas y sin contar lo del paréntesis', () => {
  expect(pt('ligo')).toEqual(['ligar']);
  expect(pt('llamo')).toEqual(['ligar']);
  expect(pt('enciendo')).toEqual(['ligar']);
  expect(pt('teléfono')).toEqual([]);
});
it('una forma de dos verbos encuentra los dos', () => { expect(pt('fui')).toEqual(['ir', 'ser']); });
