/** Plazos de las estrellas, en días. */
export const PLAZOS = { paraVerde: 7, seEnfria: 21, recuperada: 60 };

/** Hora del móvil a la que empieza el día. Antes de esa hora sigue siendo el día anterior. */
export const EMPIEZA_EL_DIA = 4;

/** Días distintos escribiéndola mal, sin acertarla en medio, que quitan una estrella. */
export const DIAS_MAL_ESCRITA = 3;

/** Palabras de una tanda. */
export const POR_TANDA = 10;

/** De ellas, las que no se han visto nunca al seguir practicando. */
export const NUEVAS_POR_TANDA = 3;

/** Del diccionario, cuántas se enseñan al buscar. */
export const HALLADAS = 30;

/** Días sin bajar la copia tras los que se recuerda. */
export const DIAS_SIN_COPIA = 7;

/** Una fallada vuelve tras estas preguntas, y no más de estas veces. */
export const VUELVE = { tras: 4, veces: 2 };

/** Memorizar: aciertos que son de test, con cuántos se sabe, y preguntas que van en medio. */
export const MEMORIZAR = { test: 2, sabida: 5, enMedio: 3 };

/** Preguntas de una tanda con la norma a la vista, antes de ocultarla. */
export const NORMA_A_LA_VISTA = 5;
