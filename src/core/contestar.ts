// Junta todo lo que cambia con una respuesta, para guardarlo de una vez.
import { acertar, fallar } from './estrellas';
import { idMarca, type Estado, type Marca, type Motivo, type Respuesta, type Tanda } from './tipos';

export const empezarTanda = (id: string, ejercicio: Tanda['ejercicio'], cola: string[], inicio: string): Tanda =>
  ({ id, ejercicio, cola, posicion: 0, aciertos: {}, falladas: [], inicio });

/** Lo que se guarda con una respuesta. `motivo` es el que se propone y `previo`, el estado de antes de responder. */
export function cambiosDe(
  respuesta: Respuesta,
  motivo: Exclude<Motivo, 'dedo'> | undefined,
  previo: Estado | undefined,
  tanda: Tanda,
): { respuesta: Respuesta; estados: Estado[]; marcas: Marca[]; tanda: Tanda } {
  const { id, elemento, fecha, resultado } = respuesta;
  const mal = resultado === 'mal';
  // Solo cuenta la primera vez que sale en la tanda.
  const repetida = tanda.cola.slice(0, tanda.posicion).includes(elemento);
  const nuevo = mal ? fallar(elemento, previo, fecha, motivo) : acertar(elemento, previo, fecha, 'escribir');
  const marca: Marca = {
    id: idMarca(id, elemento), fecha, respuesta: id, elemento,
    ...(motivo && { propuesto: motivo }),
    ...(repetida ? {} : { ...(previo && { antes: previo }), despues: nuevo }),
  };
  const posicion = tanda.posicion + 1;
  return {
    respuesta: { ...respuesta, tanda: tanda.id },
    estados: repetida ? [] : [nuevo],
    marcas: mal ? [marca] : [],
    tanda: {
      ...tanda,
      posicion,
      falladas: mal && !tanda.falladas.includes(elemento) ? [...tanda.falladas, elemento] : tanda.falladas,
      ...(posicion >= tanda.cola.length && { fin: fecha }),
    },
  };
}
