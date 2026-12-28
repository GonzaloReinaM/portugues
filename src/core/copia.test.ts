import { describe, expect, it } from 'vitest';
import { LLENO } from './datos-de-prueba';
import { exportar } from './exportar';
import { PIEZAS, TIPOS } from './formato';
import { importar } from './importar';

const FECHA = '2027-01-05T10:00:00.000Z';
const texto = exportar(LLENO, 'v', FECHA);
const lineas = (l: object[]) => l.map((x) => JSON.stringify(x)).join('\n');
const origen = { id: '1', dispositivo: 'd', perfil: 'p', fecha: FECHA, version: '0.2.1' };
const vieja = { tipo: 'respuesta', ...origen, ejercicio: 'escribir', palabra: 'w0001', es: 'noche', escrito: 'noite', buena: 'noite', resultado: 'bien' };

describe('copia', () => {
  it('lo que se exporta se vuelve a leer igual, con cada pieza llena', () => {
    expect(importar(texto)).toEqual({ ...LLENO, fecha: FECHA });
  });
  it.each(PIEZAS)('si falta una línea de %s, lo nota', (p) => {
    const sin = texto.split('\n').filter((l, i, todas) => l !== todas.find((x) => x.includes(`"tipo":"${TIPOS[p]}"`)));
    expect(() => importar(sin.join('\n'))).toThrow('incompleta');
  });
  it('una copia de formato 1 vale, y su palabra de prueba pasa a su número real', () => {
    const copia = lineas([
      { tipo: 'meta', formato: 1, version: '0.2.1', fecha: FECHA }, vieja,
      { tipo: 'nota', ...origen, pantalla: 'libro', texto: 'hola' },
      { tipo: 'fin', respuestas: 1, notas: 1 },
    ]);
    const datos = importar(copia);
    expect(datos.respuestas[0]).toMatchObject({ elemento: 'w0214', buena: 'noite' });
    expect(datos.respuestas[0]).not.toHaveProperty('palabra');
    expect(datos.notas[0]?.texto).toBe('hola');
  });
  it('una copia de formato 2 vale, con estrellas y tandas', () => {
    const copia = lineas([
      { tipo: 'meta', formato: 2, version: '0.2.1', fecha: FECHA },
      { tipo: 'estado', id: 'w0007', estrellas: 2, aMano: false, aciertoEnFrase: false, ultimoAcierto: FECHA },
      { tipo: 'tanda', id: 't', ejercicio: 'escribir', cola: ['w0001', 'w0007'], posicion: 1, falladas: ['w0001'], inicio: FECHA },
      { tipo: 'fin', respuestas: 0, notas: 0, estados: 1, tandas: 1 },
    ]);
    const datos = importar(copia);
    expect(datos.estados).toEqual([{ id: 'w0910', estrellas: 2, aMano: false, aciertoEnFrase: false, ultimoAcierto: FECHA, vistaEl: FECHA }]);
    expect(datos.tandas[0]).toMatchObject({ cola: ['w0214', 'w0910'], falladas: ['w0214'], aciertos: {} });
  });
  it('una copia de una versión más nueva se rechaza y lo dice', () => {
    expect(() => importar(texto.replace('"formato":3', '"formato":4'))).toThrow('nueva');
  });
  it.each([
    ['unas estrellas imposibles', '"estrellas":1', '"estrellas":7'],
    ['una fecha que no lo es', '"fecha":"2027-01-03T10:00:00.000Z"', '"fecha":"ayer"'],
    ['un motivo desconocido', '"motivo":"no-me-salio"', '"motivo":"porque-si"'],
    ['un id vacío', '"id":"n1"', '"id":""'],
  ])('rechaza %s', (_que, bueno, malo) => {
    expect(texto).toContain(bueno);
    expect(() => importar(texto.replace(bueno, malo))).toThrow('formato');
  });
  it('rechaza un id repetido', () => {
    const l = texto.trim().split('\n');
    expect(() => importar([...l.slice(0, 2), ...l.slice(1)].join('\n'))).toThrow('formato');
  });
  it('rechaza un fichero que no es una copia', () => {
    expect(() => importar('hola')).toThrow('formato');
  });
});
