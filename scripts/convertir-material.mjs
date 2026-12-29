// Pasa las tablas del material a las de la app, y comprueba campo a campo que no se pierde nada.
import { isDeepStrictEqual } from 'node:util';
import { sinNegrita } from './gramatica-md.mjs';
import { nombreDePagina, nombresDeNorma } from './normas.mjs';

/** Columnas de cada tabla. Si el material trae otra, hay que decidir qué se hace con ella. */
const PALABRA = [
  'id', 'pt', 'es', 'pista', 'tipo', 'genero', 'formas', 'puesto_uso', 'parecido', 'punto', 'frase_pt', 'frase_es', 'bloques',
  'se_dice', 'forma_hablada', 'fuente', 'estado',
];
export const MATERIAL = {
  palabras: PALABRA,
  'frases-por-norma': PALABRA,
  verbos: ['id_palabra', 'verbo', 'es', 'tiempo', 'eu', 'voce', 'voces', 'nos', 'irregular', 'se_ensena_en_punto', 'fuente', 'estado'],
  conjugaciones: ['id_palabra', 'verbo', 'futuro', 'condicional', 'subjuntivo', 'subjuntivo_pasado', 'subjuntivo_futuro', 'gerundio', 'participio', 'fuente', 'estado'],
  normas: ['id', 'regla', 'punto', 'ejemplos', 'excepciones', 'fuente', 'estado'],
  estructuras: ['id', 'nombre', 'punto', 'linea_uso', 'pagina', 'error_tipico', 'fuente', 'estado'],
  valoracion: ['pt', 'es', 'pista', 'genero', 'parecido', 'norma', 'contexto', 'hablada', 'falso_amigo', 'fuente', 'duda'],
  añadidas: ['pt', 'es', 'tipo', 'genero', 'parecido', 'norma', 'contexto', 'fuente'],
  'por-norma': ['pt', 'es', 'norma', 'punto', 'puesto_uso', 'fuente'],
  'huecos-normas': ['id', 'norma', 'es', 'respuesta_pt'],
  expresiones: [
    'id', 'expresion', 'traduccion', 'punto', 'tema', 'registro', 'con_quien', 'riesgo', 'region', 'respuesta_habitual', 'replica_pt', 'replica_es',
    'forma_hablada', 'se_dice', 'ya_esta_en', 'fuente', 'estado',
  ],
  'huecos-gramatica': ['id', 'estructura', 'frase_pt_con_hueco', 'respuesta', 'es', 'tambien', 'porque'],
  usos: ['id', 'formas', 'titulo', 'porque', 'pt', 'es', 'estructura', 'fuente', 'estado'],
  construcciones: ['id', 'patron', 'si_es', 'porque', 'estructura', 'pieza', 'fuente', 'estado'],
  'huecos-verbos': ['id', 'verbo', 'tiempo', 'frase_pt_con_hueco', 'respuesta', 'es'],
  segundas: ['id_palabra', 'pt', 'frase_pt', 'frase_es', 'fuente', 'estado'],
  textos: ['id', 'tipo', 'titulo', 'punto', 'nivel', 'tema', 'glosas', 'estado'],
  'textos-frases': ['id', 'texto', 'quien', 'pt', 'es'],
};
const REVISIONES = ['sin revisar', 'dudosa', 'revisada por otro agente', 'revisada por un brasileño'];

/** Las palabras de más de cada norma llevan n0001, que en la app es una norma. Aquí llevan una w delante. */
const idPalabra = (id) => (id.startsWith('n') ? `w${id}` : id);

/** El estado del material es la revisión, a veces con una nota detrás. */
function partirRevision(estado, donde) {
  const [revision, ...nota] = estado.split('; ');
  if (!REVISIONES.includes(revision)) throw new Error(`${donde}: revisión desconocida "${estado}"`);
  return { revision, nota: nota.join('; ') };
}
const juntarRevision = ({ revision, nota }) => [revision, nota].filter(Boolean).join('; ');
const comoLista = (texto) => texto.split(' / ').join('|');
const comoTexto = (lista) => lista.split('|').join(' / ');

function comprobarColumnas(tablas) {
  for (const [nombre, columnas] of Object.entries(MATERIAL)) {
    const hay = Object.keys(tablas[nombre]?.[0] ?? {});
    const mal = [...hay.filter((c) => !columnas.includes(c)).map((c) => `sobra "${c}"`), ...columnas.filter((c) => !hay.includes(c)).map((c) => `falta "${c}"`)];
    if (mal.length) throw new Error(`${nombre}.csv: ${mal.join(', ')}. Se decide qué hacer en scripts/convertir-material.mjs`);
  }
}

function convertirPalabras(tablas) {
  const normas = new Map([...tablas.valoracion, ...tablas.añadidas, ...tablas['por-norma']].map((f) => [f.pt, f.norma]));
  const palabras = [];
  const ejemplos = [];
  for (const p of [...tablas.palabras, ...tablas['frases-por-norma']]) {
    const { frase_pt: pt, frase_es: es, forma_hablada: hablada, estado, ...resto } = p;
    const id = idPalabra(p.id);
    const norma = nombresDeNorma(normas.get(p.pt) ?? '');
    if (p.parecido === 'con norma' && !norma.length) throw new Error(`${p.id} ${p.pt}: va con norma y no dice cuál`);
    palabras.push({ ...resto, id, es: comoLista(p.es), norma: norma.join('|'), ...partirRevision(estado, p.id), estado: 'activa' });
    if (!pt !== !es || (hablada && !pt)) throw new Error(`${p.id} ${p.pt}: la frase está incompleta`);
    if (pt) ejemplos.push({ id: `${id}-f1`, palabra: id, pt, es, hablada, estado: 'activa' });
  }
  return { palabras, ejemplos };
}

/** Una segunda frase para las palabras que solo tenían la suya. */
function convertirSegundas({ segundas }, palabras) {
  return segundas.map(({ id_palabra, pt: palabra, frase_pt: pt, frase_es: es }) => {
    const id = idPalabra(id_palabra);
    if (palabras.find((p) => p.id === id)?.pt !== palabra || !pt || !es) throw new Error(`segundas.csv: ${id_palabra} no es "${palabra}", o le falta la frase`);
    return { id: `${id}-f2`, palabra: id, pt, es, hablada: '', estado: 'activa' };
  });
}

/** Los huecos de una estructura y los de un verbo van juntos. Los de un verbo son de uno de sus tiempos. */
function convertirHuecos(tablas, verbos) {
  const deVerbo = ({ verbo, tiempo }) => {
    const id = verbos.find((v) => v.verbo === verbo && v.tiempo === tiempo)?.id;
    if (!id) throw new Error(`huecos-verbos: no hay ${tiempo} de "${verbo}"`);
    return id;
  };
  const hueco = (elemento, { id, frase_pt_con_hueco: pt, respuesta, es, tambien = '', porque = '' }) => {
    if (pt.split('___').length !== 2 || !respuesta || !es) throw new Error(`${id}: el hueco está mal escrito`);
    return { id, elemento, pt, respuesta, es, tambien, porque, estado: 'activa' };
  };
  return [
    ...tablas['huecos-gramatica'].map((h) => hueco(h.estructura, h)),
    ...tablas['huecos-verbos'].map((h) => hueco(deVerbo(h), h)),
  ];
}

/** La fuente y la región se quedan en el material: no hacen falta en la app y pueden nombrar sitios. */
const convertirExpresiones = ({ expresiones }) => expresiones.map((e) => ({
  id: e.id, pt: e.expresion, es: e.traduccion, punto: e.punto, tema: e.tema, con_quien: e.con_quien, riesgo: e.riesgo, respuesta: e.respuesta_habitual,
  dialogo: e.replica_pt, dialogo_es: e.replica_es, hablada: e.forma_hablada, se_dice: e.se_dice, revision: partirRevision(e.estado, e.id).revision, estado: 'activa',
}));

/** Las palabras para practicar una norma se suman a sus ejemplos, sin repetir. */
function conPractica(normas, practica) {
  const nombres = new Set(normas.map((n) => n.regla));
  const suelta = practica.find((p) => !nombres.has(nombresDeNorma(p.norma)[0]));
  if (suelta) throw new Error(`${suelta.id}: no hay página de la norma "${suelta.norma}"`);
  return normas.map((n) => ({
    ...n,
    ejemplos: [...new Set([...n.ejemplos.split('|'), ...practica.filter((p) => nombresDeNorma(p.norma)[0] === n.regla).map((p) => `${p.es}=${p.respuesta_pt}`)])].join('|'),
  }));
}

/** Al revés, para comprobar que con lo convertido se puede escribir otra vez el material. */
function deVuelta({ palabras, ejemplos, verbos, normas }) {
  const frases = new Map(ejemplos.map((e) => [e.palabra, e]));
  const pares = (texto) => texto.split('|').map((p) => p.replace('=', ' > ')).join('; ');
  return {
    palabras: palabras.map(({ norma: _norma, revision, nota, estado: _estado, ...p }) => ({
      ...p,
      id: p.id.replace(/^wn/, 'n'),
      es: comoTexto(p.es),
      frase_pt: frases.get(p.id)?.pt ?? '',
      frase_es: frases.get(p.id)?.es ?? '',
      forma_hablada: frases.get(p.id)?.hablada ?? '',
      estado: juntarRevision({ revision, nota }),
    })),
    verbos: verbos.map(({ id: _id, palabra, punto, revision, nota, estado: _estado, ...v }) => ({
      ...v, id_palabra: palabra.replace(/^wn/, 'n'), es: comoTexto(v.es), se_ensena_en_punto: punto, estado: juntarRevision({ revision, nota }),
    })),
    normas: normas.map(({ regla: _regla, explicacion, ejemplos: buenos, irregulares, revision, nota, estado: _estado, ...n }) => ({
      ...n, regla: explicacion, ejemplos: pares(buenos), excepciones: pares(irregulares), estado: juntarRevision({ revision, nota }),
    })),
  };
}

function comprobarVuelta(tablas, convertido) {
  const vuelta = deVuelta(convertido);
  const original = { ...tablas, palabras: [...tablas.palabras, ...tablas['frases-por-norma']] };
  for (const [nombre, filas] of Object.entries(vuelta)) {
    if (filas.length !== original[nombre].length) throw new Error(`${nombre}: había ${original[nombre].length} filas y salen ${filas.length}`);
    filas.forEach((f, i) => {
      if (!isDeepStrictEqual(f, { ...original[nombre][i] })) {
        const campo = Object.keys(original[nombre][i]).find((c) => f[c] !== original[nombre][i][c]);
        throw new Error(`${nombre}, ${original[nombre][i].id ?? original[nombre][i].verbo}: se pierde "${campo}"`);
      }
    });
  }
}

const letras = (s) => s.toLowerCase().replace(/[^\p{L}]/gu, '');

function convertirEstructura(e, paginas) {
  const [, fichero, numero] = /^(.+), página (\d+)$/.exec(e.pagina) ?? [];
  const p = paginas[fichero]?.get(Number(numero));
  if (!p) throw new Error(`${e.id}: no encuentro la página "${e.pagina}"`);
  // La tabla los lleva con su explicación o sin ella.
  const errores = ['', 'nota'].map((con) => p.errores.map((x) => `mal${letras(x.mal)}bien${letras(x.bien)}${letras(x[con] ?? '')}`).join(''));
  if (p.titulo !== e.nombre || p.linea !== sinNegrita(e.linea_uso)) throw new Error(`${e.id}: el título o la línea no son los de su página`);
  if (!errores.includes(letras(e.error_tipico))) throw new Error(`${e.id}: los errores típicos no son los de su página`);
  const { titulo, linea, ...pagina } = p;
  return { id: e.id, titulo, linea, punto: Number(e.punto), ...pagina, fuente: e.fuente, ...partirRevision(e.estado, e.id), estado: 'activa' };
}

/** `paginas` son las de gramática, por nombre de fichero y número. */
export function convertirMaterial(tablas, paginas) {
  comprobarColumnas(tablas);
  const pares = (texto) => texto.split('; ').map((p) => p.replace(' > ', '=')).join('|');
  const convertido = {
    ...convertirPalabras(tablas),
    verbos: tablas.verbos.map(({ id_palabra: palabra, se_ensena_en_punto: punto, estado, ...v }) => ({
      ...v, id: `${idPalabra(palabra)}-${v.tiempo}`, palabra: idPalabra(palabra), punto, es: comoLista(v.es), ...partirRevision(estado, v.verbo), estado: 'activa',
    })),
    normas: tablas.normas.map(({ regla, excepciones, estado, ...n }) => ({
      ...n, regla: nombreDePagina(n.id), explicacion: regla, ejemplos: pares(n.ejemplos), irregulares: pares(excepciones),
      ...partirRevision(estado, n.id), estado: 'activa',
    })),
  };
  comprobarVuelta(tablas, convertido);
  return { ...convertido, ejemplos: [...convertido.ejemplos, ...convertirSegundas(tablas, convertido.palabras)], normas: conPractica(convertido.normas, tablas['huecos-normas']), huecos: convertirHuecos(tablas, convertido.verbos), expresiones: convertirExpresiones(tablas),
    conjugaciones: tablas.conjugaciones.map(({ id_palabra: palabra, estado, fuente: _fuente, ...c }) => ({ ...c, id: `${idPalabra(palabra)}-tiempos`, palabra: idPalabra(palabra), revision: partirRevision(estado, c.verbo).revision, estado: 'activa' })),
    usos: tablas.usos.map(({ estado, fuente: _fuente, ...u }) => ({ ...u, revision: partirRevision(estado, u.id).revision, estado: 'activa' })),
    construcciones: tablas.construcciones.map(({ estado, fuente: _fuente, ...x }) => ({ ...x, revision: partirRevision(estado, x.id).revision, estado: 'activa' })),
    textos: tablas.textos.map(({ estado, ...x }) => ({ ...x, revision: partirRevision(estado, x.id).revision, estado: 'activa' })),
    dichos: tablas['textos-frases'].map((f) => ({ ...f, estado: 'activa' })),
    gramatica: tablas.estructuras.map((e) => convertirEstructura(e, paginas)) };
}
