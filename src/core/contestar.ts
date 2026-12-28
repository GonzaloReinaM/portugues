// Junta todo lo que cambia con una respuesta, para guardarlo de una vez.
import { acertar, fallar, ponerAMano, type Donde, type Estrellas } from './estrellas';
import { avanzar, esPractica } from './avanzar';
import { idMarca, type Estado, type Marca, type MotivoDeFallo, type Respuesta, type Tanda, type Vale } from './tipos';

/** Una tanda en `repaso` es solo práctica: guarda las respuestas y no toca las estrellas. */
export const empezarTanda = (id: string, ejercicio: Tanda['ejercicio'], cola: string[], inicio: string, fase?: 'repaso' | 'rondas'): Tanda =>
  ({ id, ejercicio, cola, posicion: 0, ...(fase && { fase }), aciertos: {}, falladas: [], inicio });

/** Lo que el usuario cambia tras ver la corrección. Vacío es dejarlo como salió. */
export interface Arreglo {
  motivo?: MotivoDeFallo;
  estrellas?: Estrellas;
  /** «También vale». Se refiere a lo último que se escribió. */
  vale?: boolean;
  /** «Se me fue el dedo». */
  reescrito?: { texto: string; resultado: Respuesta['resultado'] };
}

export interface Cambios {
  respuesta: Respuesta;
  estados: Estado[];
  marcas: Marca[];
  tanda: Tanda;
  vale?: Vale;
  quitar?: { estados?: string[]; marcas?: string[]; vale?: string };
}

const dondeFue = ({ ejercicio, frase }: Respuesta): Donde => (frase ? 'hueco' : ejercicio === 'memorizar' ? 'memorizar' : 'escribir');

/**
 * Lo que se guarda con una respuesta. `motivo` es el que se propone. `previo` y `tanda` son los de antes de responder,
 * también al cambiar algo después: así da igual cuántas veces se cambie, y se puede deshacer.
 */
export function cambiosDe(
  respuesta: Respuesta,
  motivo: MotivoDeFallo | undefined,
  previo: Estado | undefined,
  tanda: Tanda,
  arreglo?: Arreglo,
): Cambios {
  const { id, elemento, fecha } = respuesta;
  const { estrellas, vale, reescrito } = arreglo ?? {};
  const dedo = reescrito !== undefined && reescrito.resultado !== 'mal';
  const resultado = vale ? 'bien' : dedo ? reescrito.resultado : respuesta.resultado;
  const mal = resultado === 'mal';
  const elegido = dedo ? 'dedo' : arreglo?.motivo;
  // En las normas lo acertado es práctica. Una palabra del curso fallada pasa a la lista general, y se sabe porque lleva `frase`.
  const enNormas = respuesta.ejercicio === 'normas';
  // Al mezclar ejercicios, el test es para recordarla: cuenta cuando se escribe.
  const enTest = respuesta.ejercicio === 'memorizar' && tanda.ejercicio !== 'memorizar';
  const repetida = enTest || esPractica(tanda, elemento) || (enNormas && !(mal && respuesta.frase));

  function estadoNuevo(): Estado | undefined {
    if (repetida) return estrellas === undefined ? previo : ponerAMano(elemento, previo, estrellas);
    if (mal) return fallar(elemento, previo, fecha, arreglo?.motivo ?? motivo, estrellas);
    const subida = acertar(elemento, previo, fecha, dondeFue(respuesta));
    return estrellas === undefined || estrellas === subida.estrellas ? subida : ponerAMano(elemento, subida, estrellas);
  }
  const nuevo = estadoNuevo();
  const marca: Marca = {
    id: idMarca(id, elemento), fecha, respuesta: id, elemento,
    ...(motivo && { propuesto: motivo }),
    ...(elegido && { motivo: elegido }),
    ...(repetida ? {} : { ...(previo && { antes: previo }), ...(nuevo && { despues: nuevo }) }),
  };
  const conMarca = mal || dedo;
  return {
    respuesta: { ...respuesta, resultado, tanda: tanda.id, ...(reescrito && { reescrito: reescrito.texto }) },
    estados: nuevo && (arreglo || !repetida) ? [nuevo] : [],
    marcas: conMarca ? [marca] : [],
    tanda: avanzar(tanda, elemento, mal, fecha),
    ...(vale && { vale: { id, fecha, elemento: respuesta.frase ?? elemento, escrito: reescrito?.texto ?? respuesta.escrito } }),
    // Lo que se guardó antes y ya no toca.
    ...(arreglo && { quitar: { ...(!conMarca && { marcas: [marca.id] }), ...(enNormas && !nuevo && { estados: [elemento] }), ...(!vale && { vale: id }) } }),
  };
}
