// Convierte content/*.csv en el JSON que lee la app. El JSON no se edita a mano.
// Con --registrar apunta los ids nuevos. Nunca cambia uno ya apuntado.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { leerCsv } from './csv.mjs';
import { comprobarRegistro, escribirRegistro, FICHERO, identidades, leerRegistro } from './registro.mjs';
import { TABLAS, validar } from './validar.mjs';

const tablas = Object.fromEntries(TABLAS.map((n) => [n, leerCsv(readFileSync(`content/${n}.csv`, 'utf8'))]));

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
const errores = [...validar(tablas), ...comprobarRegistro(tablas, registro, publicado())];
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}

const activas = (n) => tablas[n].filter((f) => f.estado === 'activa').map((f) => {
  const fila = { ...f };
  delete fila.estado;
  if (fila.punto) fila.punto = Number(fila.punto);
  return fila;
});
const salida = Object.fromEntries(TABLAS.map((n) => [n, activas(n)]));
salida.gramatica = salida.gramatica.map((g) => ({
  ...g,
  tabla: g.tabla.split('|').map((par) => par.split('=')),
}));
mkdirSync('src/generado', { recursive: true });
writeFileSync('src/generado/contenido.json', JSON.stringify(salida, null, 1) + '\n');
