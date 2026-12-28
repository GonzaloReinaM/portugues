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

export interface Respuesta extends Origen {
  ejercicio: 'escribir';
  palabra: string;
  es: string;
  escrito: string;
  buena: string;
  resultado: 'bien' | 'tildes' | 'mal';
}

export interface Nota extends Origen {
  pantalla: string;
  texto: string;
}

/** Cómo se lleva una palabra o estructura. Si no hay registro, está sin ver (gris). */
export interface Estado {
  id: string;
  estrellas: 0 | 1 | 2 | 3;
  aMano: boolean;
  primerAcierto?: string;
  ultimoAcierto?: string;
  aciertoEnFrase: boolean;
  enfriaEl?: string;
  /** Última vez que subió sola. Como mucho una vez al día. */
  subioEl?: string;
  /** Ya se enfrió alguna vez: al recuperar el verde aguanta más. */
  seEnfrio?: boolean;
}

/** Una tanda de ejercicios, con lo necesario para seguir donde iba. */
export interface Tanda {
  id: string;
  ejercicio: 'escribir';
  /** Ids en el orden en que se preguntan. Puede crecer si una fallada vuelve. */
  cola: string[];
  posicion: number;
  falladas: string[];
  inicio: string;
  fin?: string;
}

export interface Datos {
  respuestas: Respuesta[];
  notas: Nota[];
  estados: Estado[];
  tandas: Tanda[];
}
