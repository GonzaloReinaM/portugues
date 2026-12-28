// Trae el material a content/. Uso: npm run material -- <carpeta del material>
// Se convierte todo, para comprobarlo, y se publica solo lo que diga content/seleccion.json.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { convertirMaterial, MATERIAL } from './convertir-material.mjs';
import { escribirCsv, leerCsv } from './csv.mjs';
import { leerGramatica } from './gramatica-md.mjs';
import { leerRegistro, FICHERO } from './registro.mjs';
import { seleccionar } from './seleccionar.mjs';
import { COLUMNAS } from './validar.mjs';

const carpeta = process.argv[2];
if (!carpeta || !existsSync(join(carpeta, 'palabras.csv'))) {
  console.error('Falta la carpeta del material. Uso: npm run material -- <carpeta>');
  process.exit(1);
}
const leer = (f) => readFileSync(join(carpeta, f), 'utf8');
const tablas = Object.fromEntries(Object.keys(MATERIAL).map((n) => [n, leerCsv(leer(`${n}.csv`))]));
const deGramatica = readdirSync(carpeta).filter((f) => /^gramatica-punto-\d+\.md$/.test(f));
const todo = convertirMaterial(tablas, Object.fromEntries(deGramatica.map((f) => [f, leerGramatica(leer(f))])));
console.log(`Convertido sin perder nada: ${Object.entries(todo).map(([n, f]) => `${f.length} ${n}`).join(', ')}`);

const pendientes = readdirSync(carpeta).filter((f) => ['parejas.csv', 'excepciones-normas.csv'].includes(f));
console.log(`Todavía sin convertir, cada uno en su paso: ${pendientes.join(', ')}`);

const actual = {
  ...Object.fromEntries(Object.keys(COLUMNAS).map((n) => [n, leerCsv(readFileSync(`content/${n}.csv`, 'utf8'))])),
  gramatica: JSON.parse(readFileSync('content/gramatica.json', 'utf8')),
};
const seleccion = JSON.parse(readFileSync('content/seleccion.json', 'utf8'));
const nuevo = seleccionar(todo, actual, seleccion, leerRegistro(readFileSync(FICHERO, 'utf8')));
// Lo que no puede salir de casa lo dice el material, no este repositorio.
const lista = join(carpeta, 'no-publicar.txt');
const secretas = existsSync(lista) ? readFileSync(lista, 'utf8').split('\n').filter(Boolean) : [];
const dicha = Object.values(nuevo).flat().find((f) => secretas.some((x) => JSON.stringify(f).includes(x)));
if (dicha) throw new Error(`${dicha.id}: lleva algo de no-publicar.txt`);
for (const [n, columnas] of Object.entries(COLUMNAS)) writeFileSync(`content/${n}.csv`, escribirCsv(columnas, nuevo[n]));
writeFileSync('content/gramatica.json', JSON.stringify(nuevo.gramatica, null, 1) + '\n');
console.log(`En la app: ${Object.entries(nuevo).map(([n, f]) => `${f.filter((x) => x.estado === 'activa').length} ${n}`).join(', ')}`);
