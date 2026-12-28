import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { abrirAlmacen } from './db';

describe('almacén', () => {
  it('lo guardado sigue al cerrar y volver a abrir, con el mismo dispositivo', async () => {
    const uno = await abrirAlmacen('prueba');
    const origen = uno.origen('1');
    await uno.guardarNota({ ...origen, pantalla: 'libro', texto: 'esto está mal' });
    uno.cerrar();
    const dos = await abrirAlmacen('prueba');
    expect((await dos.todo()).notas.map((n) => n.texto)).toEqual(['esto está mal']);
    expect(dos.origen('1').dispositivo).toBe(origen.dispositivo);
    dos.cerrar();
  });

  it('recuperar una copia sustituye lo que había', async () => {
    const a = await abrirAlmacen('copia');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'vieja' });
    await a.reemplazar({ respuestas: [], notas: [{ ...a.origen('1'), pantalla: 'libro', texto: 'de la copia' }] });
    expect((await a.todo()).notas.map((n) => n.texto)).toEqual(['de la copia']);
    a.cerrar();
  });

  it('si la copia falla a mitad, se queda lo que había', async () => {
    const a = await abrirAlmacen('mitad');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'intacta' });
    const rota = { ...a.origen('1'), pantalla: 'libro', texto: 'sin id', id: undefined as unknown as string };
    await expect(a.reemplazar({ respuestas: [], notas: [rota] })).rejects.toThrow();
    expect((await a.todo()).notas.map((n) => n.texto)).toEqual(['intacta']);
    a.cerrar();
  });
});
