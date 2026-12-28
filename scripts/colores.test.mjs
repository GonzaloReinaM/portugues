import { expect, it } from 'vitest';
import { sueltos } from './colores.mjs';

it('deja los colores que están en una variable', () => {
  expect(sueltos(':root { --a: #fff; --b: rgb(0 0 0); }\np { color: var(--a); white-space: nowrap; border: 1px solid var(--b); }')).toEqual([]);
});
it.each(['p { color: #ff0000; }', 'p { background: rgb(1 2 3) }', 'p { border: 1px solid red; }'])('para un color suelto: %s', (css) => {
  expect(sueltos(`:root { --a: 1px; }\n${css}`)).toEqual([expect.stringContaining('línea 2: color suelto')]);
});
it('para un texto en la hoja de estilos', () => {
  expect(sueltos('p::after { content: "Hola"; }')).toEqual([expect.stringContaining('texto suelto')]);
});
