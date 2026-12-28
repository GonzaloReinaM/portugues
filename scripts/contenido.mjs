// Convierte content/ en el JSON que lee la app. El JSON no se edita a mano.
// Con --registrar apunta los ids nuevos. Nunca cambia uno ya apuntado.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { leerCsv } from './csv.mjs';
import { diccionarioParaLaApp } from './diccionario.mjs';
import { paraLaApp } from './para-la-app.mjs';
import { comprobarRegistro, escribirRegistro, FICHERO, identidades, leerRegistro } from './registro.mjs';
import { COLUMNAS, TABLAS, validar, validarParecidas } from './validar.mjs';

const tablas = Object.fromEntries(TABLAS.map((n) =>
  [n, COLUMNAS[n] ? leerCsv(readFileSync(`content/${n}.csv`, 'utf8')) : JSON.parse(readFileSync(`content/${n}.json`, 'utf8'))]));

const parecidas = JSON.parse(readFileSync('content/parecidas.json', 'utf8').normalize('NFC'));

/** El registro que está en GitHub, para que no se pueda borrar una palabra y su línea a la vez. */
function publicado() {
  try {
    return leerRegistro(execFileSync('git', ['show', `origin/main:${FICHERO}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return new Map(); // Sin GitHub a mano solo se compara con el registro local.
  }
}

let registro = leerRegistro(readFileSync(FICHERO, 'utf8'));
if (process.argv.includes('--registrar')) {
  registro = new Map([...identidades(tablas), ...registro]);
  writeFileSync(FICHERO, escribirRegistro(registro));
}
const errores = [...validar(tablas), ...validarParecidas(parecidas, tablas.palabras), ...comprobarRegistro(tablas, registro, publicado())];
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}

mkdirSync('src/generado', { recursive: true });
const contenido = paraLaApp(tablas);
writeFileSync('src/generado/contenido.json', JSON.stringify({ ...contenido, ...parecidas }) + '\n');
const diccionario = diccionarioParaLaApp(...['diccionario', 'formas-es'].map((n) => leerCsv(readFileSync(`content/${n}.csv`, 'utf8'))), contenido.palabras);
writeFileSync('src/generado/diccionario.json', JSON.stringify(diccionario) + '\n');
