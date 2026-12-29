import { describe, expect, it } from 'vitest';
import { convertirMaterial, MATERIAL } from './convertir-material.mjs';
import { escribirCsv, leerCsv } from './csv.mjs';
import { leerGramatica } from './gramatica-md.mjs';
import { paraLaApp } from './para-la-app.mjs';
import { seleccionar } from './seleccionar.mjs';
import { COLUMNAS, validar } from './validar.mjs';

const fila = (tabla, campos) => ({ ...Object.fromEntries(MATERIAL[tabla].map((c) => [c, ''])), ...campos });
const PAGINA = `# Gramática

## 1. Pronombres

Para decir quién.

| Quién | Delante | Con com |
|---|---|---|
| yo | me | comigo |
|  | te | contigo |

- **Eu te ajudo.** Te ayudo.

**Error típico**

- Mal: Com mim. · Bien: **Comigo.** Va junto.
- Mal: Ajudo-te · Bien: **Eu te ajudo**

**Cómo se oye.** Te suena «chi».

Otra nota.

Fuente: memoria
`;
const PAGINAS = { 'gramatica-punto-01.md': leerGramatica(PAGINA) };
const material = () => ({
  palabras: [
    fila('palabras', { id: 'w1', pt: 'conta', es: 'cuenta / nota, larga', pista: 'bar', tipo: 'sustantivo', genero: 'f', formas: 'conta|contas', puesto_uso: '9', parecido: 'con norma', punto: '1', frase_pt: 'A conta, por favor', frase_es: 'La cuenta, por favor', bloques: 'a conta = la cuenta|por conta = por cuenta', se_dice: 'cõta', forma_hablada: 'A conta, faz favor', fuente: 'lista', estado: 'dudosa' }),
    fila('palabras', { id: 'w2', pt: 'ser', es: 'ser', punto: '2', estado: 'sin revisar' }),
    fila('palabras', { id: 'w3', pt: 'copo', es: 'vaso', punto: '9', estado: 'sin revisar' }),
  ],
  'frases-por-norma': [fila('frases-por-norma', { id: 'n0001', pt: 'dente', es: 'diente', punto: '1', parecido: 'con norma', estado: 'sin revisar' })],
  verbos: [fila('verbos', { id_palabra: 'w2', verbo: 'ser', es: 'ser', tiempo: 'presente', eu: 'sou', voce: 'é', voces: 'são', nos: 'somos', irregular: 'si', se_ensena_en_punto: '1', fuente: 'x', estado: 'sin revisar; una nota' })],
  conjugaciones: [fila('conjugaciones', { id_palabra: 'w2', verbo: 'ser', futuro: 'serei|será|seremos|serão', condicional: 'seria|seria|seríamos|seriam', subjuntivo: 'seja|seja|sejamos|sejam', subjuntivo_pasado: 'fosse|fosse|fôssemos|fossem', subjuntivo_futuro: 'for|for|formos|forem', gerundio: 'sendo', participio: 'sido', fuente: 'x', estado: 'sin revisar' })],
  normas: [fila('normas', { id: 'n01', regla: 'El ue suele ser o', punto: '1', ejemplos: 'puerta > porta; nuevo > novo', excepciones: 'pues > pois', fuente: 'x', estado: 'sin revisar' })],
  estructuras: [fila('estructuras', { id: 'g01', nombre: 'Pronombres', punto: '1', linea_uso: 'Para decir quién.', pagina: 'gramatica-punto-01.md, página 1', error_tipico: 'Mal: Com mim. Bien: Comigo. / Mal: Ajudo-te Bien: Eu te ajudo', fuente: 'y', estado: 'sin revisar' })],
  valoracion: [fila('valoracion', { pt: 'conta', norma: 'ue->o, -ón/-o->-ão' })],
  añadidas: [fila('añadidas', { pt: 'ser' })],
  'por-norma': [fila('por-norma', { pt: 'dente', norma: 'ie->e' })],
  'huecos-normas': [fila('huecos-normas', { id: 'nh1', norma: 'ue->o', es: 'muerte', respuesta_pt: 'morte' }), fila('huecos-normas', { id: 'nh2', norma: 'ue->o', es: 'nuevo', respuesta_pt: 'novo' })],
  expresiones: [fila('expresiones', { id: 'e1', expresion: 'Oi!', traduccion: '¡Hola!', punto: '1', con_quien: 'todos', region: 'una ciudad', fuente: 'una web', estado: 'dudosa' }), fila('expresiones', { id: 'e2', expresion: 'Falou', traduccion: 'Chao', punto: '10', con_quien: 'amigos', estado: 'sin revisar' })],
  segundas: [fila('segundas', { id_palabra: 'w1', pt: 'conta', frase_pt: 'Traz a conta', frase_es: 'Trae la cuenta', estado: 'sin revisar' })],
  'huecos-gramatica': [fila('huecos-gramatica', { id: 'h1', estructura: 'g01', frase_pt_con_hueco: '___ moro aqui.', respuesta: 'Eu', es: 'Vivo aquí.', tambien: 'Nós|A gente', porque: 'Eu es yo.' })],
  usos: [fila('usos', { id: 'u1', formas: 'no|na', titulo: 'No es em + o', porque: 'Dice dónde.', pt: 'Está no bar.', es: 'Está en el bar.', estructura: 'g01', fuente: 'una web', estado: 'sin revisar' })],
  construcciones: [fila('construcciones', { id: 'm1', patron: 'a gente ~', porque: 'Va en singular.', estructura: 'g01', pieza: 'si', fuente: 'una web', estado: 'sin revisar' })],
  'huecos-verbos': [fila('huecos-verbos', { id: 'hv1', verbo: 'ser', tiempo: 'presente', frase_pt_con_hueco: 'Eu ___ novo aqui', respuesta: 'sou', es: 'Soy nuevo aquí' })],
  textos: [fila('textos', { id: 'c1', tipo: 'chat', titulo: 'La cuenta', punto: '1', nivel: '1', tema: 'Comida', glosas: 'conta=cuenta', estado: 'sin revisar' }), fila('textos', { id: 't9', tipo: 'texto', titulo: 'Otro', punto: '9', nivel: '1', tema: 'Comida', estado: 'sin revisar' })],
  'textos-frases': [
    fila('textos-frases', { id: 'c1-1', texto: 'c1', quien: 'otro', pt: 'Oi', es: 'Hola' }), fila('textos-frases', { id: 'c1-2', texto: 'c1', quien: 'yo', pt: 'A conta', es: 'La cuenta' }),
    fila('textos-frases', { id: 't9-1', texto: 't9', pt: 'Copo', es: 'Vaso' }),
  ],
});
const convertir = (cambio = () => undefined) => {
  const m = material();
  cambio(m);
  return convertirMaterial(m, PAGINAS);
};

describe('convertir el material', () => {
  it('llega entero hasta la app', () => {
    const { palabras, ejemplos, verbos, normas, gramatica } = paraLaApp(convertir((m) => { m.palabras.forEach((p) => { p.fuente = 'lista'; }); }));
    expect(palabras.find((p) => p.id === 'w1')).toEqual({
      id: 'w1', pt: 'conta', es: ['cuenta', 'nota, larga'], pista: 'bar', tipo: 'sustantivo', genero: 'f', formas: ['conta', 'contas'],
      parecido: 'con norma', punto: 1, orden: NaN, norma: ['ue → o', '-ón → -ão'], seDice: 'cõta', revision: 'dudosa',
      bloques: [{ pt: 'a conta', es: 'la cuenta' }, { pt: 'por conta', es: 'por cuenta' }],
    });
    expect(ejemplos).toEqual([{ id: 'w1-f1', palabra: 'w1', pt: 'A conta, por favor', es: 'La cuenta, por favor', hablada: 'A conta, faz favor' }, { id: 'w1-f2', palabra: 'w1', pt: 'Traz a conta', es: 'Trae la cuenta', hablada: '' }]);
    expect(verbos).toEqual([{
      id: 'w2-presente', palabra: 'w2', verbo: 'ser', es: ['ser'], tiempo: 'presente', eu: 'sou', voce: 'é', voces: 'são', nos: 'somos',
      irregular: true, punto: 1, revision: 'sin revisar',
    }]);
    expect(normas).toEqual([{
      id: 'n01', regla: 'ue → o', explicacion: 'El ue suele ser o', punto: 1, revision: 'sin revisar',
      ejemplos: [{ es: 'puerta', pt: 'porta' }, { es: 'nuevo', pt: 'novo' }, { es: 'muerte', pt: 'morte' }], irregulares: [{ es: 'pues', pt: 'pois' }],
    }]);
    expect(gramatica).toEqual([{
      id: 'g01', titulo: 'Pronombres', linea: 'Para decir quién.', punto: 1, revision: 'sin revisar',
      tablas: [{ cabecera: ['Quién', 'Delante', 'Con com'], filas: [['yo', 'me', 'comigo'], ['', 'te', 'contigo']] }],
      ejemplos: [{ pt: 'Eu te ajudo.', es: 'Te ayudo.' }], seOye: 'Te suena «chi».', notas: ['Otra nota.'],
      errores: [{ mal: 'Com mim.', bien: 'Comigo.', nota: 'Va junto.' }, { mal: 'Ajudo-te', bien: 'Eu te ajudo', nota: '' }],
    }]);
  });
  it('las palabras de más de cada norma no chocan con las normas', () => {
    expect(convertir().palabras.map((p) => p.id)).toEqual(['w1', 'w2', 'w3', 'wn0001']);
  });
  it.each([
    ['una columna desconocida', (m) => { m.palabras.forEach((p) => { p.nueva = ''; }); }, 'palabras.csv: sobra "nueva"'],
    ['una práctica de una norma sin página', (m) => { m['huecos-normas'][0].norma = 'ie->e'; }, 'no hay página de la norma'],
    ['una columna que falta', (m) => { m.verbos.forEach((v) => { delete v.nos; }); }, 'verbos.csv: falta "nos"'],
    ['una norma sin nombre conocido', (m) => { m.valoracion[0].norma = 'zz->a'; }, 'zz->a'],
    ['una palabra con norma que no dice cuál', (m) => { m.valoracion[0].norma = ''; }, 'no dice cuál'],
    ['una revisión desconocida', (m) => { m.palabras[0].estado = 'quizá'; }, 'quizá'],
    ['una frase a medias', (m) => { m.palabras[0].frase_es = ''; }, 'incompleta'],
    ['un campo que no vuelve igual', (m) => { m.normas[0].ejemplos = 'puerta = porta'; }, 'se pierde "ejemplos"'],
    ['una página que no existe', (m) => { m.estructuras[0].pagina = 'gramatica-punto-01.md, página 7'; }, 'no encuentro la página'],
    ['un error típico distinto en la tabla y en la página', (m) => { m.estructuras[0].error_tipico = 'Mal: x Bien: y'; }, 'errores típicos'],
  ])('para con %s', (_caso, cambio, mensaje) => {
    expect(() => convertir(cambio)).toThrow(mensaje);
  });
  it('una línea que no sabe leer en una página lo para', () => {
    expect(() => leerGramatica('## 1. A\n\nLínea.\n\n**Otra cosa**\n')).toThrow('no sé leer');
    expect(() => leerGramatica('## 1. A\n\nLínea.\n\n| a | b |\n|---|---|\n| c |\n')).toThrow('no tiene 2 columnas');
  });
});

describe('elegir lo que va en la app', () => {
  const nada = { palabrasHastaPunto: 0, palabras: [], normas: [], gramatica: [] };
  const vacio = { palabras: [], ejemplos: [], verbos: [], conjugaciones: [], normas: [], gramatica: [], huecos: [], usos: [], construcciones: [], expresiones: [], textos: [], dichos: [] };
  it('hasta un punto, a mano o porque ya se publicó', () => {
    const van = (s, registro = new Map()) => seleccionar(convertir(), vacio, { ...nada, ...s }, registro).palabras.map((p) => p.id);
    expect(van({})).toEqual([]);
    expect(van({ palabrasHastaPunto: 1 })).toEqual(['w1', 'wn0001']);
    expect(van({ palabras: ['w2'] }, new Map([['w3', 'copo']]))).toEqual(['w2', 'w3']);
  });
  it('cada verbo y cada frase van con su palabra', () => {
    const n = seleccionar(convertir(), vacio, { ...nada, palabras: ['w2'] }, new Map());
    expect([n.verbos.length, n.ejemplos.length]).toEqual([1, 0]);
  });
  it('cada hueco va con su verbo o su página, y sin ellos no va', () => {
    const huecos = (mas) => seleccionar(convertir(), vacio, { ...nada, ...mas }, new Map()).huecos.map((h) => h.id);
    expect(huecos({})).toEqual([]);
    expect(huecos({ gramatica: ['g01'] })).toEqual(['h1']);
    expect(huecos({ palabras: ['w2'] })).toEqual(['hv1']);
  });
  it('los textos van por su punto o porque ya se publicaron, con sus frases', () => {
    const van = (hasta, registro = new Map()) => {
      const n = seleccionar(convertir(), vacio, { ...nada, palabrasHastaPunto: hasta }, registro);
      return [n.textos.map((x) => x.id), n.dichos.map((x) => x.id)];
    };
    expect(van(1)).toEqual([['c1'], ['c1-1', 'c1-2']]);
    expect(van(0, new Map([['t9', 'Otro']]))).toEqual([['t9'], ['t9-1']]);
  });
  it('conserva lo que no sale del material, el orden y lo retirado', () => {
    const actual = { ...vacio, palabras: [{ id: 'x1', orden: '1', estado: 'retirada' }, { id: 'w3', orden: '2', es: 'viejo', estado: 'retirada' }] };
    const { palabras } = seleccionar(convertir(), actual, { ...nada, palabrasHastaPunto: 1 }, new Map([['w3', 'copo']]));
    expect(palabras.map((p) => [p.id, p.orden, p.estado])).toEqual(
      [['x1', '1', 'retirada'], ['w3', '2', 'retirada'], ['w1', '3', 'activa'], ['wn0001', '4', 'activa']]);
    expect(palabras[1].es).toBe('vaso');
  });
});

describe('validar y escribir', () => {
  /** Un verbo no va sin sus tres primeros tiempos. */
  const conTiempos = (m) => { m.verbos.push(...['pasado', 'imperfecto'].map((tiempo) => ({ ...m.verbos[0], tiempo }))); };
  const elegido = () => seleccionar(convertir(conTiempos), { palabras: [], ejemplos: [], verbos: [], conjugaciones: [], normas: [], gramatica: [], huecos: [], usos: [], construcciones: [], expresiones: [], textos: [], dichos: [] },
    { palabrasHastaPunto: 9, palabras: [], normas: ['n01'], gramatica: ['g01'] }, new Map());
  it('una expresión no lleva a la app ni su fuente ni su región', () => {
    const [e, ...otras] = paraLaApp(elegido()).expresiones;
    expect(otras).toEqual([]);
    expect(e).toMatchObject({ id: 'e1', pt: 'Oi!', es: '¡Hola!', punto: 1, conQuien: 'todos', revision: 'dudosa' });
    expect(JSON.stringify(convertir().expresiones)).not.toMatch(/ciudad|web/);
  });
  it('un hueco lleva por qué va eso y lo que también vale, y un uso, sus formas y no su fuente', () => {
    const { huecos, usos } = paraLaApp(elegido());
    expect(huecos[0]).toMatchObject({ respuesta: 'Eu', tambien: ['Nós', 'A gente'], porque: 'Eu es yo.' });
    expect(usos).toEqual([{ id: 'u1', formas: ['no', 'na'], titulo: 'No es em + o', porque: 'Dice dónde.', pt: 'Está no bar.', es: 'Está en el bar.', estructura: 'g01' }]);
  });
  it('una regla de cómo se monta la frase llega sin su fuente y con si explica una palabra suelta', () => {
    expect(paraLaApp(elegido()).construcciones).toEqual([{ id: 'm1', patron: 'a gente ~', siEs: '', porque: 'Va en singular.', estructura: 'g01', pieza: true }]);
  });
  it('un chat llega con sus mensajes en orden y quién los dice', () => {
    expect(paraLaApp(elegido()).textos[0]).toEqual({
      id: 'c1', tipo: 'chat', titulo: 'La cuenta', punto: 1, nivel: 1, tema: 'Comida', glosas: { conta: 'cuenta' }, revision: 'sin revisar',
      frases: [{ id: 'c1-1', quien: 'otro', pt: 'Oi', es: 'Hola' }, { id: 'c1-2', quien: 'yo', pt: 'A conta', es: 'La cuenta' }],
    });
  });
  it('lo convertido pasa el validador también después de escribirlo', () => {
    const { gramatica, ...tablas } = elegido();
    const leidas = Object.fromEntries(Object.entries(COLUMNAS).map(([n, c]) => [n, leerCsv(escribirCsv(c, tablas[n]))]));
    expect(validar({ ...leidas, gramatica })).toEqual([]);
    expect(leidas.palabras[0]).toMatchObject({ es: 'cuenta|nota, larga', orden: '1' });
  });
  it.each([
    ['norma que no existe', (t) => { t.palabras[0].norma = 'zz'; }, 'la norma "zz" no existe'],
    ['traducciones con barra', (t) => { t.palabras[0].es = 'a / b'; }, 'se separan con |'],
    ['bloque sin traducción', (t) => { t.palabras[0].bloques = 'a conta'; }, 'bloque mal escrito'],
    ['dos palabras iguales', (t) => { t.palabras[1].pt = 'conta'; }, '"conta" ya es w1'],
    ['verbo sin su palabra', (t) => { t.verbos[0].palabra = 'w99'; }, 'la palabra w99 no existe'],
    ['un verbo sin uno de sus tiempos', (t) => { t.verbos.splice(1, 1); }, 'falta el pasado'],
    ['un tiempo sin todas las personas', (t) => { t.conjugaciones[0].futuro = 'serei|será'; }, 'el futuro no tiene cuatro personas'],
    ['hueco de algo que no existe', (t) => { t.huecos[0].elemento = 'g99'; }, 'no hay verbo ni gramática g99'],
    ['un hueco de una página sin su porqué', (t) => { t.huecos[0].porque = ''; }, 'falta por qué va eso'],
    ['un uso con una página que no existe', (t) => { t.usos[0].estructura = 'g99'; }, 'la página g99 no existe'],
    ['una regla con una página que no existe', (t) => { t.construcciones[0].estructura = 'g99'; }, 'm1: la página g99 no existe'],
    ['frase sin hueco', (t) => { t.huecos[0].pt = 'Eu moro aqui.'; }, 'tiene que haber un hueco'],
    ['un nivel que no existe', (t) => { t.textos[0].nivel = '4'; }, 'el nivel "4" no existe'],
    ['un tipo que no es texto ni chat', (t) => { t.textos[0].tipo = 'carta'; }, 'el tipo "carta" no existe'],
    ['un mensaje sin quién', (t) => { t.dichos[0].quien = ''; }, 'no se sabe quién las dice'],
    ['un texto sin frases', (t) => { t.dichos = []; }, 'c1: le faltan frases'],
    ['una frase de un texto que no existe', (t) => { t.dichos[0].texto = 'c9'; }, 'el texto c9 no existe'],
    ['fila de gramática corta', (t) => { t.gramatica[0].tablas[0].filas[0] = ['yo']; }, 'otro número de columnas'],
  ])('avisa de %s', (_caso, romper, mensaje) => {
    const t = Object.fromEntries(Object.entries(COLUMNAS).map(([n, c]) => [n, leerCsv(escribirCsv(c, elegido()[n]))]));
    const tablas = { ...t, gramatica: structuredClone(elegido().gramatica) };
    romper(tablas);
    expect(validar(tablas).join()).toContain(mensaje);
  });
});
