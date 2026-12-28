import { describe, expect, it } from 'vitest';
import { leerCsv } from './csv.mjs';
import { comprobarRegistro, escribirRegistro, leerRegistro } from './registro.mjs';
import { validar, validarParecidas } from './validar.mjs';

describe('contenido', () => {
  it('lee comas dentro de comillas', () => {
    expect(leerCsv('a,b\n"uno, dos",tres\n')).toEqual([{ a: 'uno, dos', b: 'tres' }]);
  });
  it('avisa si un ejemplo apunta a una palabra que no existe', () => {
    const ejemplos = [{ id: 'e1', palabra: 'w9', pt: 'a', es: 'b', hablada: '', estado: 'activa' }];
    expect(validar({ ejemplos })).toEqual(['e1: la palabra w9 no existe']);
  });
});

describe('palabras parecidas', () => {
  const par = (a, b) => [{ pt: a, es: 'x' }, { pt: b, es: 'y' }];
  it('deja las que solo cambian en una tilde', () => {
    expect(validarParecidas({ parejas: [par('avó', 'avô')], plurales: [], equivalentes: { você: ['tu'] } }, [{ pt: 'você' }])).toEqual([]);
  });
  it('para las que cambian en algo más, y lo que no es del curso', () => {
    expect(validarParecidas({ parejas: [par('copo', 'corpo')], plurales: [], equivalentes: { você: ['tu'] } }, [])).toEqual([
      expect.stringContaining('"copo" y "corpo" no son una pareja'), expect.stringContaining('"você" no existe')]);
  });
  it('un plural que es otra palabra tiene que ser una de sus formas', () => {
    const con = (...plurales) => validarParecidas({ parejas: [], plurales, equivalentes: {} }, [{ pt: 'ele', formas: 'ele|eles' }]);
    expect(con(par('ele', 'eles'))).toEqual([]);
    expect(con(par('ele', 'elas'), par('ela', 'elas'), par('ele', 'ele'))).toHaveLength(3);
  });
});

describe('registro de ids', () => {
  const tablas = (pt) => ({ palabras: [{ id: 'w1', pt, es: 'noche' }] });
  const registro = new Map([['w1', 'noite']]);
  it('se lee igual que se escribe, también con comas', () => {
    const conComa = new Map([...registro, ['n1', 'a, b']]);
    expect(leerRegistro(escribirRegistro(conComa))).toEqual(conComa);
  });
  it('deja pasar lo que no cambia de palabra', () => {
    expect(comprobarRegistro(tablas('noite'), registro, registro)).toEqual([]);
  });
  it('para si un id cambia de palabra', () => {
    expect(comprobarRegistro(tablas('que'), registro)).toEqual([expect.stringContaining('era "noite" y ahora es "que"')]);
  });
  it('para si hay un id nuevo sin registrar', () => {
    expect(comprobarRegistro(tablas('noite'), new Map())).toEqual([expect.stringContaining('npm run registrar')]);
  });
  it('para si desaparece un id, aunque se borre también del registro', () => {
    expect(comprobarRegistro({}, registro)).toEqual([expect.stringContaining('Ha desaparecido el id w1')]);
    expect(comprobarRegistro({}, new Map(), registro)).toEqual([expect.stringContaining('Ha desaparecido el id w1')]);
  });
  it('para si se quita del registro un id publicado', () => {
    expect(comprobarRegistro(tablas('noite'), new Map(), registro)).toEqual([expect.stringContaining('ya estaba publicado')]);
  });
});
