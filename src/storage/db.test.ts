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
});
