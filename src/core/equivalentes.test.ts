import { expect, test } from 'vitest';
import { comoLaBuena, soloElOrden } from './equivalentes';

test.each([
  ['Vou na padaria.', 'Vou à padaria.', 'vou à padaria'],
  ['Vou ao médico', 'Eu vou no médico', 'vou no médico'],
  ['mora em uma casa', 'Mora numa casa.', 'mora numa casa'],
  ['nós vamos sair', 'A gente vai sair.', 'a gente vai sair'],
  ['São 6 horas', 'São seis horas', 'são seis horas'],
  ['Nós vamos no bar hoje', 'A gente vai ao bar hoje? Vamos, sim!', 'a gente vai ao bar hoje'],
  ['em novembro nós vamos ao Brasil', 'Em novembro a gente vai pro Brasil', 'em novembro a gente vai pro brasil'],
  ['O menino está aqui', 'O garoto está aqui.', 'o garoto está aqui'], ['Onde está o banheiro?', 'Onde fica o banheiro?', 'onde fica o banheiro'],
  ['nós moramos aqui', 'A gente mora aqui.', 'a gente mora aqui'], ['a gente precisa sair', 'Nós temos que sair.', 'nós temos que sair'], ['Ela vive no Brasil', 'Ela mora no Brasil.', 'ela mora no brasil'],
  ['Eu falo com ela outra vez', 'Falo com ela de novo', 'eu falo com ela de novo'], ['Tenho 20 anos', 'Tenho vinte anos.', 'tenho vinte anos'], ['são 40 reais', 'São quarenta reais.', 'são quarenta reais'],
  ['ela disse que vem', 'Ela falou que vem', 'ela falou que vem'],
])('%s vale por %s', (escrito, buena, queda) => { expect(comoLaBuena(escrito, buena).frase).toBe(queda); });

test.each([
  ['vou à padaria', 'Vou à padaria.'], ['estou na padaria', 'Estou à porta'], ['falo português', 'Digo a verdade'], ['vou a padaria', 'Vou à padaria'], ['vou ao médico', 'Vou à padaria'],
])('%s no se toca', (escrito, buena) => { expect(comoLaBuena(escrito, buena).frase).toBe(escrito); });

test('dice qué palabras de la buena no se escribieron', () => {
  expect(comoLaBuena('Ela falou que vai na festa', 'Ela disse que vai à festa').cambiadas).toEqual(['disse', 'à']);
  expect(comoLaBuena('Ela disse que vem', 'Ela disse que vem').cambiadas).toEqual([]);
});

test.each([
  ['eu vou amanhã', 'Amanhã eu vou.', true], ['Obrigado, mãe', 'Mãe, obrigado', true], ['eu hoje trabalho', 'Eu trabalho hoje', true], ['a gente se vê na sexta', 'na sexta a gente se vê', true],
  ['ela ama ele', 'Ele ama ela', false], ['eu quero não ir', 'Eu não quero ir', false], ['eu vou', 'Amanhã eu vou', false], ['a casa branca grande', 'a grande casa branca', false],
])('«%s» por «%s», solo cambia el orden: %s', (escrito, buena, vale) => { expect(soloElOrden(escrito, buena)).toBe(vale); });
