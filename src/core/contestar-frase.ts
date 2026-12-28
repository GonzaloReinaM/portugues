// Lo que cambia al escribir una frase entera, o al leer una en portugués. Al escribir suben las palabras que están bien y bajan solo las que se marcan.
import { avanzar, esPractica } from './avanzar';
import type { Cambios } from './contestar';
import { acertar, fallar, leer, ponerAMano, type Donde, type Estrellas } from './estrellas';
import { idMarca, type Estado, type MotivoDeFallo, type Respuesta, type Tanda } from './tipos';

export interface ArregloDeFrase {
  vale?: boolean;
  /** Las que el usuario dice que tuvo mal, con su porqué. */
  marcadas: Record<string, MotivoDeFallo>;
  /** Las estrellas que ha puesto a mano después de responder. Mandan sobre las que salgan. */
  puestas?: Partial<Record<string, Estrellas>>;
}

/** Una palabra de la frase, con lo que tenía antes de responder. */
export interface DeLaFrase {
  id: string;
  acertada: boolean;
  /** Solo está en lo que se ha leído. Si se tocó no se da por sabida. */
  leida?: 'sin tocar' | 'tocada';
  previo: Estado | undefined;
}

const DONDE: Partial<Record<Respuesta['ejercicio'], Donde>> = { textos: 'texto', chats: 'chat' };

/** `palabras` y `tanda` son de antes de responder, también al marcar después. Así se puede deshacer. */
export function cambiosDeFrase(respuesta: Respuesta, palabras: readonly DeLaFrase[], tanda: Tanda, { vale, marcadas, puestas }: ArregloDeFrase): Cambios {
  const { id, elemento, fecha, frase, ejercicio } = respuesta;
  const practica = esPractica(tanda, elemento);
  const nuevas = palabras.map((p) => {
    const motivo = marcadas[p.id];
    const alEscribir = (): Estado | undefined => (p.acertada || vale ? acertar(p.id, p.previo, fecha, DONDE[ejercicio] ?? 'frase') : p.previo);
    const alLeer = (): Estado | undefined => (p.leida === 'tocada' ? p.previo : leer(p.id, p.previo, fecha));
    const sale = motivo ? fallar(p.id, p.previo, fecha, motivo) : p.leida ? alLeer() : alEscribir();
    const aMano = puestas?.[p.id];
    return { ...p, motivo, estado: aMano === undefined ? sale : ponerAMano(p.id, sale, aMano) };
  });
  const resultado = vale ? 'bien' : respuesta.resultado;
  return {
    respuesta: { ...respuesta, resultado, tanda: tanda.id },
    estados: nuevas.flatMap(({ estado }) => (estado && !practica ? [estado] : [])),
    marcas: nuevas.flatMap(({ id: palabra, motivo, previo, estado }) => (motivo ? [{
      id: idMarca(id, palabra), fecha, respuesta: id, elemento: palabra, motivo,
      ...(!practica && { ...(previo && { antes: previo }), ...(estado && { despues: estado }) }),
    }] : [])),
    // Una frase fallada no vuelve en la misma tanda: vuelve otro día, o al repasar.
    tanda: { ...avanzar(tanda, elemento, false, fecha), ...(resultado === 'mal' && { falladas: [...tanda.falladas, frase ?? elemento] }) },
    ...(vale && { vale: { id, fecha, elemento: frase ?? elemento, escrito: respuesta.escrito } }),
    quitar: {
      estados: nuevas.filter(({ estado }) => !estado).map((p) => p.id),
      marcas: nuevas.filter(({ motivo }) => !motivo).map((p) => idMarca(id, p.id)),
      ...(!vale && { vale: id }),
    },
  };
}
