import type { Datos, Estado } from './tipos';

const f = (dia: number) => `2027-01-${String(dia).padStart(2, '0')}T10:00:00.000Z`;
const origen = (id: string, dia: number) => ({ id, dispositivo: 'd1', perfil: 'p1', fecha: f(dia), version: '0.3.0' });
const antes: Estado = { id: 'w0427', estrellas: 2, aMano: false, aciertoEnFrase: false };
const despues: Required<Estado> = {
  id: 'w0427', estrellas: 1, aMano: true, primerAcierto: f(1), ultimoAcierto: f(2), ultimoFallo: f(3), vistaEl: f(3),
  aciertoEnFrase: true, malEscrita: [f(3)], enfriaEl: f(20), subioEl: f(2), seEnfrio: true,
};

/** Un ejemplo de cada pieza con todos sus campos llenos. `Required` obliga a añadir aquí los nuevos. */
export const LLENO: { [P in keyof Datos]: Required<Datos[P][number]>[] } = {
  respuestas: [{
    ...origen('r1', 3), ejercicio: 'normas', elemento: 'w0427', frase: 'f1', tanda: 't1',
    es: 'corazón', escrito: 'corazão', reescrito: 'corasão', buena: 'coração', resultado: 'mal', norma: 'bien',
  }],
  notas: [{ ...origen('n1', 3), pantalla: 'escribir', elemento: 'w0427', texto: 'esto me aburre' }],
  estados: [despues],
  tandas: [{
    id: 't1', ejercicio: 'normas', material: 'x1', cola: ['w0427', 'w0214'], posicion: 1, fase: 'final',
    aciertos: { w0427: 2 }, falladas: ['w0427'], inicio: f(3), fin: f(4),
  }],
  marcas: [{
    id: 'r1/w0427', fecha: f(3), respuesta: 'r1', elemento: 'w0427', propuesto: 'mal-escrita', motivo: 'no-me-salio',
    antes, despues,
  }],
  valen: [{ id: 'r1', fecha: f(3), elemento: 'w0427', escrito: 'corazão' }],
  ajustes: [{ id: 'perfil', valor: 'p1' }, { id: 'tema', valor: 'oscuro' }],
};
