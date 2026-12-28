// Convierte content/*.csv en el JSON que lee la app. El JSON no se edita a mano.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { leerCsv } from './csv.mjs';
import { validarPalabras } from './validar.mjs';

const filas = leerCsv(readFileSync('content/palabras.csv', 'utf8'));
const publicados = readFileSync('content/ids-publicados.txt', 'utf8').split('\n').filter(Boolean);
const errores = validarPalabras(filas, publicados);
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}
const todos = [...new Set([...publicados, ...filas.map((f) => f.id)])];
writeFileSync('content/ids-publicados.txt', todos.join('\n') + '\n');
const activas = filas.filter((f) => f.estado === 'activa').map(({ id, es, pt }) => ({ id, es, pt }));
mkdirSync('src/generado', { recursive: true });
writeFileSync('src/generado/palabras.json', JSON.stringify(activas, null, 1) + '\n');
