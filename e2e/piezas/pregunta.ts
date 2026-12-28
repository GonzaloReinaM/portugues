// La pantalla de la pregunta de verdad, solo con las palabras que se le digan: pregunta.html?coração,copo
// Con #fin=1, el final de la tanda con todas falladas.
import '../../src/ui/estilos.css';
import { crearDetector } from '../../src/core/detectar';
import { crearDiccionario } from '../../src/core/diccionario';
import type { Contenido } from '../../src/core/tipos';
import { crearCabecera } from '../../src/features/ejercicios/cabecera';
import { pantallaEscribir } from '../../src/features/ejercicios/escribir';
import { finDeTanda } from '../../src/features/ejercicios/fin';
import generado from '../../src/generado/contenido.json';
import { abrirAlmacen } from '../../src/storage/db';
import { boton, el } from '../../src/ui/el';
import { crearFichas } from '../../src/ui/ficha';

const datos = generado as Contenido;
const pedidas = decodeURIComponent(location.search.slice(1)).split(',');
const palabras = datos.palabras.filter((p) => pedidas.includes(p.pt));
const almacen = await abrirAlmacen();
// Todas vistas, para que se pregunten sin enseñarlas.
const opciones = new URLSearchParams(location.hash.slice(1));
const estrellas = Number(opciones.get('estrellas') ?? 0) as 0 | 1 | 2 | 3;
const vistas = palabras.map((p) => ({ id: p.id, estrellas, aMano: false, aciertoEnFrase: false }));
await almacen.guardar({ estados: vistas });
const diccionario = crearDiccionario(datos);
const nada = (): void => undefined;
const alFallar = (e: unknown): void => { document.body.prepend(el('p', { textContent: String(e) })); };
const fichas = crearFichas(diccionario);
const nota = el('span');
const pantalla = opciones.has('fin')
  ? el('section', { className: 'ejercicio' }, ...finDeTanda(palabras.map((palabra, i) => ({ palabra, estado: vistas[i] })), {
    cabecera: crearCabecera(nota, nada), almacen, alFallar, ficha: fichas.abrir, repasar: nada, otra: nada, volver: nada,
  }))
  : await pantallaEscribir({
    palabras, diccionario, detectar: crearDetector(datos, diccionario), almacen, fichas, nota, delante: nada, salir: nada, alFallar,
  });
document.body.append(el('main', {}, pantalla), el('nav', {}, boton('Barra', nada)));
