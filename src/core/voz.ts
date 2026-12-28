interface Voz {
  name: string;
  lang: string;
  /** La voz está en el móvil y no necesita conexión. */
  localService: boolean;
}

/** La mejor voz para el portugués: primero de Brasil y, a igualdad, la que está en el móvil. */
export function elegirVoz<V extends Voz>(voces: readonly V[]): V | undefined {
  // Android escribe pt_BR donde otros ponen pt-BR.
  const idioma = (v: V) => v.lang.toLowerCase().replace('_', '-');
  const nota = (v: V) => (idioma(v).startsWith('pt-br') ? 2 : 0) + (v.localService ? 1 : 0);
  return voces.filter((v) => /^pt(-|$)/.test(idioma(v))).sort((a, b) => nota(b) - nota(a))[0];
}
