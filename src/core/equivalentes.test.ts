import { expect, test } from 'vitest';
import { comoLaBuena } from './equivalentes';

test.each([
  ['Vou na padaria.', 'Vou à padaria.', 'vou à padaria'],
  ['Vou ao médico', 'Eu vou no médico', 'vou no médico'],
  ['mora em uma casa', 'Mora numa casa.', 'mora numa casa'],
  ['nós vamos sair', 'A gente vai sair.', 'a gente vai sair'],
  ['São 6 horas', 'São seis horas', 'são seis horas'],
  ['Nós vamos no bar hoje', 'A gente vai ao bar hoje? Vamos, sim!', 'a gente vai ao bar hoje'],
  ['em novembro nós vamos ao Brasil', 'Em novembro a gente vai pro Brasil', 'em novembro a gente vai pro brasil'],
  ['ela disse que vem', 'Ela falou que vem', 'ela falou que vem'],
])('%s vale por %s', (escrito, buena, queda) => { expect(comoLaBuena(escrito, buena).frase).toBe(queda); });

test.each([
  ['vou à padaria', 'Vou à padaria.'], ['estou na padaria', 'Estou à porta'], ['falo português', 'Digo a verdade'], ['vou a padaria', 'Vou à padaria'], ['vou ao médico', 'Vou à padaria'],
])('%s no se toca', (escrito, buena) => { expect(comoLaBuena(escrito, buena).frase).toBe(escrito); });

test('dice qué palabras de la buena no se escribieron', () => {
  expect(comoLaBuena('Ela falou que vai na festa', 'Ela disse que vai à festa').cambiadas).toEqual(['disse', 'à']);
  expect(comoLaBuena('Ela disse que vem', 'Ela disse que vem').cambiadas).toEqual([]);
});
