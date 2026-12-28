// Lo que cambia al escribir una frase entera: suben las palabras que están bien y bajan solo las que se marcan.
import { avanzar, esPractica } from './avanzar';
import type { Cambios } from './contestar';
import { acertar, fallar } from './estrellas';
import { idMarca, type Estado, type MotivoDeFallo, type Respuesta, type Tanda } from './tipos';

export interface ArregloDeFrase {
  vale?: boolean;
  /** Las que el usuario dice que tuvo mal, con su porqué. */
  marcadas: Record<string, MotivoDeFallo>;
}

/** Una palabra de la frase, con lo que tenía antes de responder. */
export interface DeLaFrase {
  id: string;
  acertada: boolean;
  previo: Estado | undefined;
}

/** `palabras` y `tanda` son de antes de responder, también al marcar después. Así se puede deshacer. */
export function cambiosDeFrase(respuesta: Respuesta, palabras: readonly DeLaFrase[], tanda: Tanda, { vale, marcadas }: ArregloDeFrase): Cambios {
  const { id, elemento, fecha, frase } = respuesta;
  const practica = esPractica(tanda, elemento);
  const nuevas = palabras.map((p) => {
    const motivo = marcadas[p.id];
    const estado = motivo ? fallar(p.id, p.previo, fecha, motivo)
      : p.acertada || vale ? acertar(p.id, p.previo, fecha, 'frase') : p.previo;
    return { ...p, motivo, estado };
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
