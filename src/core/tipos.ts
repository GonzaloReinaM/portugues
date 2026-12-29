type Revision = 'sin revisar' | 'dudosa' | 'revisada por otro agente' | 'revisada por un brasileño';

/** Algo en portugués con su traducción. */
interface Par {
  pt: string;
  es: string;
}

export interface Palabra {
  id: string;
  pt: string;
  /** Una o varias traducciones. */
  es: string[];
  /** Aclara la traducción si es ambigua. */
  pista: string;
  tipo: string;
  genero: string;
  /** Plurales, femeninos y conjugaciones que cuentan como la misma palabra. */
  formas: string[];
  seDice: string;
  parecido: string;
  /** Nombres de las normas que sigue. */
  norma: string[];
  punto: number;
  orden: number;
  bloques: Par[];
  revision: Revision;
}

export interface Norma {
  id: string;
  /** Su nombre, por ejemplo «ch → it». Es el que llevan las palabras. */
  regla: string;
  explicacion: string;
  ejemplos: Par[];
  irregulares: Par[];
  punto: number;
  revision: Revision;
}

export interface Ejemplo extends Par {
  id: string;
  palabra: string;
  /** Como se oye al hablar, si es distinto. */
  hablada: string;
}

/** Un tiempo de un verbo. El verbo es una palabra, y sus estrellas son las de la palabra. */
export interface Verbo {
  id: string;
  palabra: string;
  verbo: string;
  es: string[];
  tiempo: 'presente' | 'pasado' | 'imperfecto';
  eu: string;
  voce: string;
  voces: string;
  nos: string;
  irregular: boolean;
  punto: number;
  revision: Revision;
}

/** Los demás tiempos de un verbo: `eu|você|nós|vocês`. Solo se miran, no se preguntan. */
export type Conjugacion = { id: string; palabra: string } & Record<'futuro' | 'condicional' | 'subjuntivo' | 'subjuntivo-pasado' | 'subjuntivo-futuro' | 'gerundio' | 'participio', string>;

/** Cómo se usa una palabra, cuando saber qué quiere decir no basta. */
export interface Uso {
  id: string;
  formas: string[];
  titulo: string;
  porque: string;
  pt: string;
  es: string;
  /** La página de gramática que lo cuenta entero, si la hay. */
  estructura: string;
}

/** Una regla de cómo se monta una frase, y cómo reconocerla. */
export interface Construccion {
  id: string;
  /** Con `~` para una palabra, `~r` para un infinitivo y `<ir>` para las formas de un verbo. */
  patron: string;
  /** Si está, tiene que salir también en la traducción. */
  siEs: string;
  porque: string;
  estructura: string;
  pieza: boolean;
}

export interface Estructura {
  id: string;
  titulo: string;
  linea: string;
  punto: number;
  tablas: { cabecera: string[]; filas: string[][] }[];
  ejemplos: Par[];
  errores: { mal: string; bien: string; nota: string }[];
  seOye: string;
  notas: string[];
  revision: Revision;
}

/** Una frase con `___` donde falta algo. `elemento` es el verbo o la página de gramática que se practica. */
interface Hueco extends Par {
  id: string;
  elemento: string;
  respuesta: string;
  tambien: string[];
  porque: string;
}

/** Algo que se dice entero, con a quién se le puede decir. */
export interface Expresion extends Par {
  id: string;
  punto: number;
  tema: string;
  conQuien: string;
  riesgo: string;
  respuesta: string;
  dialogo: string;
  dialogoEs: string;
  hablada: string;
  seDice: string;
  revision: Revision;
}

/** Una frase de un texto o un mensaje de un chat. */
export interface Dicho extends Par {
  id: string;
  /** En un chat, quién habla. */
  quien: '' | 'yo' | 'otro';
}

/** Un texto o un chat. */
export interface Material {
  id: string;
  tipo: 'texto' | 'chat';
  titulo: string;
  punto: number;
  /** De 1, fácil, a 3, difícil. */
  nivel: 1 | 2 | 3;
  tema: string;
  /** Lo que quieren decir ahí las palabras que no son del curso. */
  glosas: Record<string, string | undefined>;
  revision: Revision;
  frases: Dicho[];
}

export interface Contenido {
  textos: Material[];
  palabras: Palabra[];
  normas: Norma[];
  ejemplos: Ejemplo[];
  verbos: Verbo[];
  conjugaciones: Conjugacion[];
  gramatica: Estructura[];
  huecos: Hueco[];
  usos: Uso[];
  construcciones: Construccion[];
  expresiones: Expresion[];
  /** Palabras distintas que solo cambian en una tilde. Es una lista cerrada. */
  parejas: Par[][];
  /** Formas que significan otra cosa (*vocês* no es *você*), así que no valen por la primera. Lista cerrada. */
  plurales: Par[][];
  /** Lo que vale igual que una palabra sin ser una de sus formas. */
  equivalentes: Record<string, string[]>;
  /** Con la misma traducción, pero no valen la una por la otra. */
  noValen: string[][];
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
  /** Lo segundo que se escribió, si se fue el dedo. Lo primero sigue en `escrito`. */
  reescrito?: string;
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

type Motivo = 'no-la-sabia' | 'no-me-salio' | 'otra' | 'mal-escrita' | 'gramatica' | 'dedo';

/** Los que se eligen. «dedo» no lo es: sale de reescribirla bien. */
export type MotivoDeFallo = Exclude<Motivo, 'dedo'>;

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
