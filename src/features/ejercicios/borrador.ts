import type { Almacen } from '../../storage/db';

/** Lo que se lleva hecho de una parte de un texto y todavía no es una respuesta. */
interface Borrador {
  de: string;
  escrito: string;
  noSabidas: string[];
  tocadas: string[];
  /** Por dónde se iba leyendo. */
  donde: number;
}

/** Solo se guarda el último: si se vuelve a esa parte, sigue como estaba. */
export async function abrirBorrador(almacen: Almacen, de: string, alFallar: (e: unknown) => void) {
  const guardado = JSON.parse(await almacen.ajuste('borrador') ?? '{}') as Partial<Borrador>;
  let actual: Borrador = { escrito: '', noSabidas: [], tocadas: [], donde: 0, ...(guardado.de === de && guardado), de };
  return {
    ...actual,
    apuntar(cambio: Partial<Borrador>): void {
      actual = { ...actual, ...cambio };
      almacen.guardarAjuste('borrador', JSON.stringify(actual)).catch(alFallar);
    },
  };
}
