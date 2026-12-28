export interface Palabra {
  id: string;
  es: string;
  pt: string;
  punto: number;
  norma: string;
}

export interface Norma {
  id: string;
  regla: string;
  explicacion: string;
}

export interface Ejemplo {
  id: string;
  palabra: string;
  pt: string;
  es: string;
}

export interface Verbo {
  id: string;
  es: string;
  pt: string;
  eu: string;
  voce: string;
  nos: string;
  voces: string;
  punto: number;
}

export interface Estructura {
  id: string;
  titulo: string;
  linea: string;
  tabla: string[][];
  error: string;
  punto: number;
}

export interface Contenido {
  palabras: Palabra[];
  normas: Norma[];
  ejemplos: Ejemplo[];
  verbos: Verbo[];
  gramatica: Estructura[];
}

/** Identifica cada dato para poder juntar móviles o personas más adelante. */
export interface Origen {
  id: string;
  dispositivo: string;
  perfil: string;
  fecha: string;
  version: string;
}

type Ejercicio = 'escribir' | 'memorizar' | 'normas' | 'gramatica' | 'frases' | 'textos' | 'chats';

export interface Respuesta extends Origen {
  ejercicio: Ejercicio;
  /** Id de lo que se preguntaba: palabra, estructura o frase. */
  elemento: string;
  /** Id de la frase en la que iba, si el elemento es una palabra dentro de una frase. */
  frase?: string;
  tanda?: string;
  es: string;
  escrito: string;
  buena: string;
  resultado: 'bien' | 'tildes' | 'mal';
  /** Solo en normas, que llevan dos resultados. */
  norma?: 'bien' | 'mal';
}

export interface Nota extends Origen {
  pantalla: string;
  /** Id de la palabra o frase que había delante. */
  elemento?: string;
  texto: string;
}

/** Cómo se lleva una palabra o estructura. Si no hay registro, está sin ver (gris). */
export interface Estado {
  id: string;
  estrellas: 0 | 1 | 2 | 3;
  aMano: boolean;
  primerAcierto?: string;
  ultimoAcierto?: string;
  ultimoFallo?: string;
  /** Última vez que salió, se acertara o no. */
  vistaEl?: string;
  aciertoEnFrase: boolean;
  /** Fechas en que se escribió mal desde el último acierto. */
  malEscrita?: string[];
  enfriaEl?: string;
  /** Última vez que subió sola. Como mucho una vez al día. */
  subioEl?: string;
  /** Ya se enfrió alguna vez: al recuperar el verde aguanta más. */
  seEnfrio?: boolean;
}

export type Motivo = 'no-la-sabia' | 'no-me-salio' | 'otra' | 'mal-escrita' | 'gramatica' | 'dedo';

/** Qué se tuvo mal en una respuesta. Guarda el estado de antes para poder deshacer. */
export interface Marca {
  /** `idMarca(respuesta, elemento)`: volver a marcar lo mismo la cambia, no la duplica. */
  id: string;
  fecha: string;
  respuesta: string;
  elemento: string;
  propuesto?: Motivo;
  motivo?: Motivo;
  antes?: Estado;
  despues?: Estado;
}

export const idMarca = (respuesta: string, elemento: string): string => `${respuesta}/${elemento}`;

/** Una respuesta que el usuario dio por buena. Su id es el de la respuesta. */
export interface Vale {
  id: string;
  fecha: string;
  elemento: string;
  escrito: string;
}

/** Una tanda de ejercicios, con lo necesario para seguir donde iba. */
export interface Tanda {
  id: string;
  ejercicio: Ejercicio;
  /** Id del texto o del chat, si la tanda es uno. */
  material?: string;
  /** Ids en el orden en que se preguntan. Puede crecer si una fallada vuelve. */
  cola: string[];
  posicion: number;
  fase?: string;
  /** Aciertos de cada elemento, para las rondas. */
  aciertos: Record<string, number>;
  falladas: string[];
  inicio: string;
  fin?: string;
}

/** Preferencias que viajan en la copia. */
export interface Ajuste {
  id: string;
  valor: string;
}

/** Todo el progreso. Cada pieza es un almacén de la base y un tipo de línea de la copia. */
export interface Datos {
  respuestas: Respuesta[];
  notas: Nota[];
  estados: Estado[];
  tandas: Tanda[];
  marcas: Marca[];
  valen: Vale[];
  ajustes: Ajuste[];
}

export type Pieza = keyof Datos;
