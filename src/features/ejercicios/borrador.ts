import { leido } from '../../core/texto';
import type { Almacen } from '../../storage/db';

/** Lo que se lleva hecho de una parte de un texto, o de una pregunta, y todavía no es una respuesta. */
interface Borrador {
  escrito: string;
  noSabidas: string[];
  tocadas: string[];
  /** Por dónde se iba leyendo. */
  donde: number;
  /** En un ejercicio, de qué tanda es. Solo hay una abierta. */
  tanda?: string;
}

/** Cuántas partes a medias se guardan. */
const CABEN = 20;

/** Al volver a esa parte, sigue como estaba. Cuando ya se ha respondido, se borra y no se apunta más. */
export async function abrirBorrador(almacen: Almacen, de: string, alFallar: (e: unknown) => void) {
  const { [de]: suyo, ...otros } = leido(await almacen.ajuste('borrador')) as Partial<Record<string, Borrador>>;
  let actual: Borrador = { escrito: '', noSabidas: [], tocadas: [], donde: 0, ...suyo };
  let cerrado = false;
  const guardar = (que: object): void => { almacen.guardarAjuste('borrador', JSON.stringify(que)).catch(alFallar); };
  return {
    ...actual,
    apuntar(cambio: Partial<Borrador>): void {
      if (cerrado) return;
      actual = { ...actual, ...cambio };
      guardar({ ...Object.fromEntries(Object.entries(otros).slice(1 - CABEN)), [de]: actual });
    },
    cerrar(): void {
      if (cerrado) return;
      cerrado = true;
      guardar(otros);
    },
  };
}
