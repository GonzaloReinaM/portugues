// Pone al día los registros de antes de la base 4 y de las copias de formato 1 y 2.
// Lo usan la base al actualizarse y la importación, para que las dos lleguen a lo mismo.
import type { Pieza } from './tipos';

/** Desde esta versión de la base los registros ya están convertidos. */
export const BASE_CONVERTIDA = 4;

export type Registro = Record<string, unknown>;

/** Las palabras de prueba llevaban números que en el curso son de otras palabras. */
const IDS_DE_PRUEBA: ReadonlyMap<unknown, string> = new Map([
  ['w0001', 'w0214'], ['w0002', 'w0427'], ['w0003', 'w0591'], ['w0004', 'w0192'], ['w0005', 'w0005'],
  ['w0006', 'x0001'], ['w0007', 'w0910'], ['w0008', 'w0115'], ['w0009', 'w0078'], ['w0010', 'w0011'],
]);

const alDia = (id: unknown): unknown => IDS_DE_PRUEBA.get(id) ?? id;
const lista = (ids: unknown): unknown => (Array.isArray(ids) ? ids.map(alDia) : ids);

export function convertir(pieza: Pieza, viejo: Registro): Registro {
  if (pieza === 'respuestas') {
    const { palabra, ...resto } = viejo;
    return { ...resto, elemento: alDia(palabra) };
  }
  if (pieza === 'estados') {
    const visto = viejo['ultimoAcierto'];
    return { ...viejo, id: alDia(viejo['id']), ...(visto === undefined ? {} : { vistaEl: visto }) };
  }
  if (pieza === 'tandas') {
    return { ...viejo, cola: lista(viejo['cola']), falladas: lista(viejo['falladas']), aciertos: {} };
  }
  return viejo;
}
