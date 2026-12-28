import { expect, it } from 'vitest';
import { esMayor } from './mayor.mjs';

it.each([
  ['0.4.0', '0.3.0', true], ['0.3.1', '0.3.0', true], ['0.10.0', '0.9.9', true], ['1.0.0', '0.9.9', true],
  ['0.3.0', '0.3.0', false], ['0.3.9', '0.4.0', false], ['0.9.0', '0.10.0', false],
])('%s frente a %s', (a, b, mayor) => {
  expect(esMayor(a, b)).toBe(mayor);
});
