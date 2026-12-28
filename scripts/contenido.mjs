// Convierte content/*.csv en el JSON que lee la app. El JSON no se edita a mano.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { leerCsv } from './csv.mjs';
import { TABLAS, validar } from './validar.mjs';

const tablas = Object.fromEntries(TABLAS.map((n) => [n, leerCsv(readFileSync(`content/${n}.csv`, 'utf8'))]));
const publicados = readFileSync('content/ids-publicados.txt', 'utf8').split('\n').filter(Boolean);
const errores = validar(tablas, publicados);
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}
const todos = [...new Set([...publicados, ...Object.values(tablas).flatMap((t) => t.map((f) => f.id))])];
writeFileSync('content/ids-publicados.txt', todos.join('\n') + '\n');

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
