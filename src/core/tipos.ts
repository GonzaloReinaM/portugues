export interface Palabra {
  id: string;
  es: string;
  pt: string;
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
