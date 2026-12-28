import { describe, expect, it } from 'vitest';
import { acertadas, compararFrase, type Entera } from './frases';

const PAREJAS = [[{ pt: 'e', es: 'y' }, { pt: 'é', es: 'es' }], [{ pt: 'esta', es: 'esta' }, { pt: 'está', es: 'está' }], [{ pt: 'avó', es: 'abuela' }, { pt: 'avô', es: 'abuelo' }]];
const ver = (escrita: string, buena: string) => compararFrase(escrita, buena, PAREJAS);
const MADRE = 'A minha mãe está em casa';
const TRABAJO = 'Amanhã eu tenho trabalho.';
const CAFE = '— Você toma café com leite? — Tomo, sim.';

describe('frase entera', () => {
  it.each([
    [MADRE, MADRE], ['a minha mãe está em casa.', MADRE], ['Minha mãe está em casa', MADRE], ['a minha mãe tá em casa', MADRE], ['minha mãe  tá em casa!', MADRE],
    ['A minha mãe está em casa', 'Minha mãe está em casa'],
    ['Amanhã tenho trabalho', TRABAJO], ['amanhã eu tenho trabalho', TRABAJO], ['Eu estou aqui', 'Estou aqui'], ['tô aqui', 'Eu estou aqui'],
    ['Cê toma café com leite? Tomo sim', CAFE], ['você toma café com leite tomo sim', CAFE],
    ['Quer café?', 'Você quer café?'], ['Quando chega?', 'Quando você chega?'], ['Que horas sai?', 'A que horas sai?'], ['Chego na sexta', 'Chego na sexta-feira'],
    ['É um presente pra senhora', 'É um presente para a senhora'], ['É um presente para a senhora', 'É um presente pra senhora'], ['pro senhor', 'para o senhor'],
    ['Vamo pra casa', 'Vamos para casa'], ['É tão bom', 'É tão bom'], ['Eles tão bem', 'Eles estão bem'],
    ['A casa de minha mãe', 'A casa da minha mãe'], ['Então eu pago', 'Ah, então eu pago!'], ['ah então pago', 'Ah, então eu pago!'], ['A casa da minha mãe', 'A casa de minha mãe'], ['Está em seu quarto', 'Está no seu quarto'],
  ])('«%s» vale por «%s»', (escrita, buena) => { expect(ver(escrita, buena).resultado).toBe('bien'); });

  it.each([
    ['A minha mae está em casa', MADRE, ['mae']], ['amanha eu tenho trabalho', TRABAJO, ['amanha']], ['voce toma cafe com leite? tomo sim', CAFE, ['voce', 'cafe']],
  ])('«%s» solo falla en tildes', (escrita, buena, tildes) => {
    const c = ver(escrita, buena);
    expect(c.resultado).toBe('tildes');
    expect(c.suyas.filter((s) => s.como === 'tilde').map((s) => s.texto)).toEqual(tildes);
  });

  it.each([
    ['A minha mãe esta em casa', MADRE, ['esta'], ['está']], ['O minha mãe está em casa', MADRE, ['o'], []], ['A minha pai está em casa', MADRE, ['pai'], ['mãe']],
    ['A minha mãe está na casa', MADRE, ['na'], ['em']], ['A minha mãe está casa', MADRE, [], ['em']], ['A minha mãe está em a casa', MADRE, ['a'], []],
    ['Ela tenho trabalho amanhã', TRABAJO, ['ela', 'amanhã'], ['amanhã']], ['Amanhã eu tem trabalho', TRABAJO, ['tem'], ['tenho']], ['Amanhã eu teño trabajo', TRABAJO, ['teño', 'trabajo'], ['tenho', 'trabalho']],
    ['A avó é boa', 'O avô é bom', ['a', 'avó', 'boa'], ['o', 'avô', 'bom']], ['Ele e bom', 'Ele é bom', ['e'], ['é']],
    ['Você toma café? Tomo, sim', CAFE, [], ['com', 'leite']], ['tu toma café com leite tomo sim', CAFE, ['tu'], []],
    ['A casa do minha mãe', 'A casa da minha mãe', ['do'], []], ['pra o senhor', 'para a senhora', ['o', 'senhor'], ['senhora']], ['pra senhor', 'para o senhor', [], ['o']], ['para senhora', 'para a senhora', [], ['a']],
    ['É para', 'É para você', [], ['você']], ['', 'Eu também', [], ['também']], ['xyz', 'Boa noite', ['xyz'], ['boa']], ['É tao bom', 'É muito bom', ['tao'], ['muito']],
  ])('«%s» por «%s» marca lo suyo y lo que tocaba', (escrita, buena, suyas, tocaba) => {
    const c = ver(escrita, buena);
    const palabras = buena.toLowerCase().match(/\p{L}+/gu) ?? [];
    expect(c.resultado).toBe('mal');
    expect(c.suyas.filter((s) => s.como === 'falla').map((s) => s.texto)).toEqual(suyas);
    expect(palabras.filter((_, i) => c.buenas[i] === 'falla')).toEqual(expect.arrayContaining(tocaba));
  });
});

it('están bien las escritas igual o con otra tilde, y no las que faltan', () => {
  const palabra = (id: string) => ({ texto: id, de: { id, pt: id } });
  const entera = { trozos: [palabra('você'), { texto: ' ' }, palabra('fala'), { texto: ', ' }, palabra('mãe'), { texto: '.' }], palabras: [] } as unknown as Entera;
  expect(acertadas(entera, ver('voce mãe', 'Você fala, mãe.'))).toEqual(['você', 'mãe']);
  expect(acertadas(entera, ver('voce mãe', 'Você fala, mãe.'), ['mãe'])).toEqual(['você']);
});
