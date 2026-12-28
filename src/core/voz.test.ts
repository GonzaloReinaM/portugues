import { expect, it } from 'vitest';
import { elegirVoz } from './voz';

const voz = (name: string, lang: string, localService = true) => ({ name, lang, localService });
const dePortugal = voz('portugal', 'pt-PT');
const deRed = voz('red', 'pt-BR', false);
const deBrasil = voz('brasil', 'pt_BR');

it('prefiere Brasil y, dentro de Brasil, la que está en el móvil', () => {
  expect(elegirVoz([voz('es', 'es-ES'), dePortugal, deRed, deBrasil])).toBe(deBrasil);
  expect(elegirVoz([dePortugal, deRed])).toBe(deRed);
  expect(elegirVoz([voz('es', 'es-ES'), dePortugal])).toBe(dePortugal);
});
it('no da una de otro idioma', () => {
  expect(elegirVoz([voz('es', 'es-ES'), voz('otra', 'ptx')])).toBeUndefined();
  const ninguna: ReturnType<typeof voz>[] = [];
  expect(elegirVoz(ninguna)).toBeUndefined();
});
