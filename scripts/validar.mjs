// Comprueba el contenido. Devuelve la lista de errores en español.
import { NORMAS } from './normas.mjs';

/** Columnas de cada tabla de content/. La gramática va aparte, en JSON, porque lleva tablas dentro. */
export const COLUMNAS = {
  palabras: [
    'id', 'pt', 'es', 'pista', 'tipo', 'genero', 'formas', 'se_dice', 'parecido', 'norma', 'punto', 'orden', 'bloques', 'puesto_uso',
    'fuente', 'revision', 'nota', 'estado',
  ],
  ejemplos: ['id', 'palabra', 'pt', 'es', 'hablada', 'estado'],
  verbos: ['id', 'palabra', 'verbo', 'es', 'tiempo', 'eu', 'voce', 'voces', 'nos', 'irregular', 'punto', 'fuente', 'revision', 'nota', 'estado'],
  conjugaciones: ['id', 'palabra', 'verbo', 'futuro', 'condicional', 'subjuntivo', 'subjuntivo_pasado', 'subjuntivo_futuro', 'gerundio', 'participio', 'revision', 'estado'],
  normas: ['id', 'regla', 'explicacion', 'ejemplos', 'irregulares', 'punto', 'fuente', 'revision', 'nota', 'estado'],
  expresiones: ['id', 'pt', 'es', 'punto', 'tema', 'con_quien', 'riesgo', 'respuesta', 'dialogo', 'dialogo_es', 'hablada', 'se_dice', 'revision', 'estado'],
  huecos: ['id', 'elemento', 'pt', 'respuesta', 'es', 'tambien', 'porque', 'estado'],
  usos: ['id', 'formas', 'titulo', 'porque', 'pt', 'es', 'estructura', 'revision', 'estado'],
  construcciones: ['id', 'patron', 'si_es', 'porque', 'estructura', 'pieza', 'revision', 'estado'],
  textos: ['id', 'tipo', 'titulo', 'punto', 'nivel', 'tema', 'glosas', 'revision', 'estado'],
  dichos: ['id', 'texto', 'quien', 'pt', 'es', 'estado'],
};
const OBLIGATORIAS = {
  palabras: ['es', 'pt', 'punto', 'orden', 'revision'],
  normas: ['regla', 'explicacion'],
  ejemplos: ['palabra', 'pt', 'es'],
  // *Chover* solo tiene una persona.
  verbos: ['palabra', 'verbo', 'es', 'tiempo', 'voce', 'punto'],
  conjugaciones: ['palabra', 'verbo', 'gerundio', 'participio'],
  gramatica: ['titulo', 'linea', 'tablas', 'punto'],
  expresiones: ['pt', 'es', 'punto', 'con_quien', 'revision'],
  huecos: ['elemento', 'pt', 'respuesta', 'es'],
  usos: ['formas', 'titulo', 'porque', 'pt', 'es'],
  construcciones: ['patron', 'porque'],
  textos: ['tipo', 'titulo', 'punto', 'nivel', 'tema', 'revision'],
  dichos: ['texto', 'pt', 'es'],
};
/** Quién puede hablar en cada tipo de texto. */
const QUIEN = { texto: [''], chat: ['yo', 'otro'] };
const TIEMPOS = ['presente', 'pasado', 'imperfecto'];
export const TABLAS = Object.keys(OBLIGATORIAS);

const sinMarcas = (s) => s.normalize('NFD').replace(/\p{M}/gu, '');

/** Las parejas que solo cambian en una tilde, las formas que son otra palabra, lo que vale igual que una palabra y lo que no. */
export function validarParecidas({ parejas, plurales, equivalentes, noValen = [] }, palabras) {
  const errores = [];
  for (const [a, b] of parejas) {
    if (!a?.es || !b?.es || a.pt === b.pt || sinMarcas(a.pt) !== sinMarcas(b.pt)) errores.push(`parecidas.json: "${a?.pt}" y "${b?.pt}" no son una pareja`);
  }
  for (const [una, varias] of plurales.flatMap(([primera, ...resto]) => resto.map((r) => [primera, r]))) {
    const formas = palabras.find((p) => p.pt === una?.pt)?.formas.split('|') ?? [];
    if (!una?.es || !varias?.es || una.pt === varias.pt || !formas.includes(varias.pt)) errores.push(`parecidas.json: "${varias?.pt}" no es una forma de "${una?.pt}"`);
  }
  for (const pt of [...Object.keys(equivalentes), ...noValen.flat()]) if (!palabras.some((p) => p.pt === pt)) errores.push(`parecidas.json: la palabra "${pt}" no existe`);
  return errores;
}

export function validar(tablas) {
  const errores = [];
  const vistos = new Set();
  for (const [nombre, filas] of Object.entries(tablas)) {
    const hay = Object.keys(filas[0] ?? {});
    if (COLUMNAS[nombre] && filas.length && hay.join() !== COLUMNAS[nombre].join()) errores.push(`${nombre}.csv: las columnas no son las esperadas`);
    filas.forEach((f, n) => {
      const donde = `${nombre}, fila ${n + 2}`;
      for (const k of ['id', ...OBLIGATORIAS[nombre]]) if (!f[k]) errores.push(`${donde}: falta "${k}"`);
      if (!['activa', 'retirada'].includes(f.estado)) errores.push(`${donde}: estado desconocido "${f.estado}"`);
      if (vistos.has(f.id)) errores.push(`${donde}: id repetido ${f.id}`);
      vistos.add(f.id);
    });
  }
  const activas = (nombre) => (tablas[nombre] ?? []).filter((f) => f.estado === 'activa');
  const palabras = new Set(activas('palabras').map((p) => p.id));
  const escritas = new Map();
  for (const p of activas('palabras')) {
    for (const n of (p.norma ?? '').split('|').filter(Boolean)) if (!NORMAS.has(n)) errores.push(`${p.id}: la norma "${n}" no existe`);
    if (/ \/ /.test(p.es)) errores.push(`${p.id}: las traducciones se separan con | y no con barra`);
    for (const b of (p.bloques ?? '').split('|').filter(Boolean)) if (b.split(' = ').length !== 2) errores.push(`${p.id}: bloque mal escrito "${b}"`);
    if (escritas.has(p.pt)) errores.push(`${p.id}: "${p.pt}" ya es ${escritas.get(p.pt)}`);
    escritas.set(p.pt, p.id);
  }
  for (const nombre of ['ejemplos', 'verbos', 'conjugaciones']) {
    for (const f of activas(nombre)) if (!palabras.has(f.palabra)) errores.push(`${f.id}: la palabra ${f.palabra} no existe`);
  }
  for (const v of activas('verbos')) if (!TIEMPOS.includes(v.tiempo)) errores.push(`${v.id}: el tiempo "${v.tiempo}" no existe`);
  // Un verbo sin alguno de sus tiempos saldría a medias en su ficha.
  for (const c of activas('conjugaciones')) {
    for (const t of TIEMPOS) if (!activas('verbos').some((v) => v.palabra === c.palabra && v.tiempo === t)) errores.push(`${c.id}: falta el ${t}`);
    for (const t of ['futuro', 'condicional', 'subjuntivo', 'subjuntivo_pasado', 'subjuntivo_futuro']) if (c[t].split('|').length !== 4) errores.push(`${c.id}: el ${t} no tiene cuatro personas`);
  }
  for (const n of activas('normas')) if (!NORMAS.has(n.regla)) errores.push(`${n.id}: la norma "${n.regla}" no existe`);
  const conEstrellas = new Set([...activas('gramatica'), ...activas('verbos')].map((f) => f.id));
  for (const h of activas('huecos')) {
    if (!conEstrellas.has(h.elemento)) errores.push(`${h.id}: no hay verbo ni gramática ${h.elemento}`);
    if (h.pt.split('___').length !== 2) errores.push(`${h.id}: tiene que haber un hueco, y solo uno`);
  }
  const paginas = new Set(activas('gramatica').map((g) => g.id));
  for (const u of [...activas('usos'), ...activas('construcciones')]) if (u.estructura && !paginas.has(u.estructura)) errores.push(`${u.id}: la página ${u.estructura} no existe`);
  for (const h of activas('huecos')) if (paginas.has(h.elemento) && !h.porque) errores.push(`${h.id}: falta por qué va eso`);
  for (const x of activas('textos')) {
    const suyas = activas('dichos').filter((f) => f.texto === x.id);
    if (!['1', '2', '3'].includes(x.nivel)) errores.push(`${x.id}: el nivel "${x.nivel}" no existe`);
    if (!QUIEN[x.tipo]) errores.push(`${x.id}: el tipo "${x.tipo}" no existe`);
    else if (!suyas.length || suyas.some((f) => !QUIEN[x.tipo].includes(f.quien))) errores.push(`${x.id}: le faltan frases, o no se sabe quién las dice`);
  }
  for (const f of activas('dichos')) if (!activas('textos').some((x) => x.id === f.texto)) errores.push(`${f.id}: el texto ${f.texto} no existe`);
  for (const g of activas('gramatica')) {
    if (g.tablas.some((x) => x.filas.some((f) => f.length !== x.cabecera.length))) errores.push(`${g.id}: hay una fila con otro número de columnas`);
  }
  return errores;
}
