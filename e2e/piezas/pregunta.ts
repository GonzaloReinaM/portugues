// La pantalla de la pregunta de verdad, solo con las palabras que se le digan: pregunta.html?coração,copo
import '../../src/ui/estilos.css';
import { crearDetector } from '../../src/core/detectar';
import { crearDiccionario } from '../../src/core/diccionario';
import type { Contenido } from '../../src/core/tipos';
import { pantallaEscribir } from '../../src/features/ejercicios/escribir';
import generado from '../../src/generado/contenido.json';
import { abrirAlmacen } from '../../src/storage/db';
import { boton, el } from '../../src/ui/el';
import { crearFichas } from '../../src/ui/ficha';

const datos = generado as Contenido;
const pedidas = decodeURIComponent(location.search.slice(1)).split(',');
const palabras = datos.palabras.filter((p) => pedidas.includes(p.pt));
const almacen = await abrirAlmacen();
// Todas vistas, para que se pregunten sin enseñarlas.
const vistas = palabras.map((p) => ({ id: p.id, estrellas: 0 as const, aMano: false, aciertoEnFrase: false }));
const diccionario = crearDiccionario(datos);
const nada = (): void => undefined;
const pantalla = await pantallaEscribir({
  palabras, diccionario, detectar: crearDetector(datos, diccionario), almacen: { ...almacen, estados: () => Promise.resolve(vistas) },
  fichas: crearFichas(diccionario), nota: el('span'), salir: nada, alFallar: (e) => { throw e; },
});
document.body.append(el('main', {}, pantalla), el('nav', {}, boton('Barra', nada)));
