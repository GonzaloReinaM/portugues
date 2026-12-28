import { describe, expect, it } from 'vitest';
import generado from '../generado/contenido.json';
import { crearDetector, recordando } from '../core/detectar';
import { crearDiccionario } from '../core/diccionario';
import type { Contenido, Palabra } from '../core/tipos';

const curso = generado as Contenido;
const de = (id: string, pt: string, es: string, tipo: string, formas: string[]): Palabra => ({
  id, pt, es: [es], tipo, formas, pista: '', genero: '', seDice: '', parecido: '', norma: [], punto: 1, orden: 999, bloques: [], revision: 'sin revisar',
});
// El curso de verdad, y las de la ficha que aún no tiene.
const contenido: Contenido = { ...curso, palabras: [...curso.palabras,
  de('x1', 'café', 'café', 'sustantivo', []), de('x2', 'segunda-feira', 'lunes', 'sustantivo', []), de('x3', 'está', 'está', 'adjetivo', [])] };
const detectar = crearDetector(contenido, crearDiccionario(contenido));

function ver(pide: string, escribe: string) {
  const palabra = contenido.palabras.find((p) => p.pt === pide);
  if (!palabra) throw new Error(`«${pide}» no está en el curso`);
  return detectar(escribe, palabra);
}
/** Las letras marcadas de lo escrito y de la buena. */
const marcadas = ({ suyo, buena }: ReturnType<typeof ver>) =>
  [suyo, buena].map(({ texto, marcas }) => marcas.map((i) => texto[i]).join('')).join(' ');

describe('los casos de la ficha', () => {
  it.each(['coração', 'Coração', '«coração »'])('D2, %s es acierto', (escribe) => {
    expect(ver('coração', escribe)).toMatchObject({ que: 'buena', resultado: 'bien' });
    expect(ver('coração', escribe).forma).toBeUndefined();
  });
  it.each([
    ['segunda-feira', 'segunda feira', undefined], ['ônibus', 'o ônibus', undefined], ['oi', 'olá', 'olá'], ['você', 'tu', 'tu'], ['você', 'cê', 'cê'], ['para', 'pra', 'pra'],
    ['direito', 'direita', 'direita'], ['obrigado', 'obrigada', 'obrigada'],
  ])('D2, %s con «%s» es acierto', (pide, escribe, forma) => {
    const d = ver(pide, escribe);
    expect(d).toMatchObject({ que: 'buena', resultado: 'bien' });
    expect(d.forma).toBe(forma);
    expect(d.motivo).toBeUndefined();
  });
  it.each([
    ['garoto', 'menino'], ['tchau', 'adeus'], ['de novo', 'outra vez'], ['ligar', 'telefonar'], ['achar', 'acreditar'], ['segunda-feira', 'segunda'], ['jantar', 'janta'],
  ])('%s con «%s» también vale', (pide, escribe) => { expect(ver(pide, escribe).resultado).toBe('bien'); });
  it.each([
    ['manhã', 'amanhã'], ['amanhã', 'manhã'], ['manhã', 'amanha'], ['tudo', 'todo'], ['todo', 'tudo'], ['procurar', 'buscar'], ['buscar', 'procurar'], ['desculpa', 'com licença'], ['com licença', 'desculpa'],
  ])('%s con «%s» no vale, aunque se traduzcan igual', (pide, escribe) => { expect(ver(pide, escribe)).toMatchObject({ que: 'otra', resultado: 'mal' }); });
  it('las que se traducen igual y no valen llevan una pista en al menos una', () => {
    const pista = (pt: string): string => curso.palabras.find((p) => p.pt === pt)?.pista ?? '';
    expect(curso.noValen.filter((par) => !par.some(pista))).toEqual([]);
  });
  it('D4, la tilde se marca', () => {
    expect(ver('café', 'cafe')).toMatchObject({ que: 'tilde', resultado: 'tildes', suyo: { texto: 'cafe', marcas: [3] }, buena: { texto: 'café', marcas: [3] } });
  });
  it.each([['avô', 'avó', 'abuela'], ['nós', 'nos', 'nos / en los'], ['nos', 'nós', 'nosotros'],
    ['você', 'vocês', 'vosotros'], ['ele', 'eles', 'ellos'], ['o', 'os', 'los'], ['o', 'as', 'las'], ['o', 'a', 'la'], ['ela', 'elas', 'ellas'], ['dele', 'deles', 'de ellos'], ['dela', 'delas', 'de ellas'], ['está', 'esta', 'esta']])('D3, %s con %s es otra palabra', (pide, escribe, es) => {
    expect(ver(pide, escribe)).toMatchObject({ que: 'pareja', resultado: 'mal', motivo: 'otra', otra: { pt: escribe, es } });
  });
  it.each([['copo', 'corpo', 'cuerpo'], ['sogro', 'sogra', 'suegra']])('D5, %s con %s dice qué es', (pide, escribe, es) => {
    expect(ver(pide, escribe)).toMatchObject({ que: 'otra', resultado: 'mal', motivo: 'otra', otra: { pt: escribe, es } });
  });
  it.each([['corazao', 'z ç'], ['coracao', 'c ç']])('D6, «%s» marca la letra', (escribe, letras) => {
    const d = ver('coração', escribe);
    expect(d).toMatchObject({ que: 'mal-escrita', resultado: 'mal', motivo: 'mal-escrita' });
    expect(marcadas(d)).toBe(letras);
  });
  it('D7, no se parece a nada y no propone motivo', () => {
    const d = ver('copo', 'xyz');
    expect(d).toMatchObject({ que: 'nada', resultado: 'mal' });
    expect(d.motivo).toBeUndefined();
  });
  it.each(['', '  ', '?'])('D1, «%s» es no la sabía', (escribe) => {
    expect(ver('copo', escribe)).toMatchObject({ que: 'vacio', resultado: 'mal', motivo: 'no-la-sabia' });
  });
  it('otra forma del verbo es fallo', () => {
    expect(ver('ser', 'sou')).toMatchObject({ que: 'verbo', resultado: 'mal' });
  });
});

describe('más de treinta del punto 1', () => {
  it.each([
    // Pide, escribe, qué sale y las letras marcadas de una y otra.
    ['obrigado', 'obligado', 'mal-escrita', 'l r'],
    ['noite', 'noche', 'mal-escrita', 'ch it'],
    ['muito', 'mucho', 'mal-escrita', 'ch it'],
    ['trabalho', 'trabalo', 'mal-escrita', ' h'],
    ['trabalho', 'trabajo', 'mal-escrita', 'j lh'],
    ['senhor', 'señor', 'mal-escrita', 'ñ nh'],
    ['amanhã', 'amaña', 'mal-escrita', 'ñ nh'],
    ['cidade', 'ciudad', 'mal-escrita', 'u e'],
    ['informação', 'informasão', 'mal-escrita', 's ç'],
    ['pessoa', 'pesoa', 'mal-escrita', ' s'],
    ['governo', 'gobierno', 'mal-escrita', 'bi v'],
    ['tempo', 'tenpo', 'mal-escrita', 'n m'],
    ['dormir', 'dromir', 'mal-escrita', 'ro or'],
    ['bom dia', 'bon dia', 'mal-escrita', 'n m'],
    ['por favor', 'porfavor', 'mal-escrita', '  '],
    ['ônibus', 'a ônibus', 'mal-escrita', 'a  '],
    ['não', 'nao', 'tilde', 'a ã'],
    ['família', 'familia', 'tilde', 'i í'],
    ['ônibus', 'o onibus', 'tilde', 'o ô'],
    ['amanhã', 'amanha', 'tilde', 'a ã'],
    ['oi', 'ola', 'tilde', 'a á'],
    ['mãe', 'a mae', 'tilde', 'a ã'],
    ['pai', 'mãe', 'otra', ''],
    ['noite', 'leite', 'otra', ''],
    ['porta', 'ponte', 'otra', ''],
    ['cidade', 'idade', 'otra', ''],
    ['amigo', 'amigas', 'buena', ''],
    ['certo', 'tudo bem', 'buena', ''],
    ['festa', 'uma festa', 'buena', ''],
    ['falar', 'falo', 'verbo', ''],
    ['comer', 'como', 'verbo', ''],
    ['copo', 'vaso', 'nada', ''],
    ['oi', 'eu', 'otra', ''],
    ['cara', 'rostro', 'nada', ''],
    // En una corta se perdona una letra, y en una larga dos. Dos letras giradas cuentan como una.
    ['copo', 'cpoo', 'mal-escrita', 'po op'],
    ['copo', 'capa', 'nada', ''],
    ['trabalho', 'tramajo', 'nada', ''],
  ])('%s con «%s» es %s', (pide, escribe, que, letras) => {
    const d = ver(pide, escribe);
    expect(d.que).toBe(que);
    if (letras) expect(marcadas(d)).toBe(letras);
  });
});

it('la respuesta buena de cada palabra del curso es acierto', () => {
  for (const p of curso.palabras) expect(detectar(p.pt.toUpperCase(), p), p.pt).toMatchObject({ que: 'buena', resultado: 'bien' });
});

describe('lo que se dio por bueno', () => {
  const [oi, copo] = ['oi', 'copo'].map((pt) => contenido.palabras.find((p) => p.pt === pt));
  if (!oi || !copo) throw new Error('faltan palabras');
  const valen = [{ id: 'r1', fecha: '2027-01-01', elemento: copo.id, escrito: 'Vaso ' }];
  it('vale la próxima vez, solo para esa palabra y solo eso', () => {
    expect(recordando(detectar, valen, 'vaso', copo)).toMatchObject({ que: 'buena', resultado: 'bien', forma: 'vaso' });
    expect(recordando(detectar, valen, 'vaso', oi).resultado).toBe('mal');
    expect(recordando(detectar, valen, 'vasoo', copo).resultado).toBe('mal');
    expect(recordando(detectar, [], 'vaso', copo).resultado).toBe('mal');
    expect(recordando(detectar, valen, 'copo', copo)).toEqual(detectar('copo', copo));
  });
});

it('el plural de un pronombre tampoco vale sin su tilde', () => { expect(ver('você', 'voces').resultado).toBe('mal'); });
