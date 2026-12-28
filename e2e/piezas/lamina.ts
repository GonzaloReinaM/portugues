// Todas las piezas comunes juntas, en cada estado. Solo para las pruebas y las capturas.
import '../../src/ui/estilos.css';
import { boton, el } from '../../src/ui/el';
import { fila } from '../../src/ui/fila';
import { botonIcono } from '../../src/ui/icono';
import { crearPanel } from '../../src/ui/panel';
import { puntos } from '../../src/ui/puntos';

const toques = el('p', { role: 'status', textContent: '0' });
const tocar = (): void => { toques.textContent = String(Number(toques.textContent) + 1); };
const apagado = <T extends HTMLElement>(e: T): T => { e.toggleAttribute('disabled', true); return e; };
const panel = crearPanel();
const LARGA = 'llamar (por teléfono) / encender';

document.body.append(el('main', {},
  toques,
  el('h2', { textContent: 'Botones' }),
  boton('Principal', tocar, 'uno'), apagado(boton('Principal apagado', tocar, 'uno')),
  boton('Secundario', tocar), apagado(boton('Secundario apagado', tocar)),
  el('h2', { textContent: 'Iconos' }),
  el('div', { className: 'arriba' }, botonIcono('nota', 'Nota', tocar), apagado(botonIcono('cerrar', 'Cerrar apagado', tocar))),
  el('h2', { textContent: 'Filas y estrellas' }),
  el('ul', {},
    fila('ligar', LARGA, tocar, puntos(undefined, tocar)),
    fila('ficar', 'quedarse', tocar, puntos(0, tocar)),
    fila('conta', 'cuenta', tocar, puntos(1, tocar)),
    fila('noite', 'noche', tocar, puntos(2, tocar)),
    fila('casa', 'casa', tocar, puntos(3, tocar)),
    fila('aqui', 'aquí', tocar, apagado(puntos(3, tocar))),
    fila('tchau', 'adiós / chao', tocar)),
  el('h2', { textContent: 'Sin tocar' }), puntos(2),
  boton('Abrir panel', () => { panel.abrir('Ficha', el('h1', { className: 'grande', textContent: 'ligar' }), el('p', { textContent: LARGA }), el('div', { className: 'caja' }, el('p', { textContent: 'Una caja' }))); }),
  boton('Abrir panel vacío', () => { panel.abrir('Vacío'); }),
));
