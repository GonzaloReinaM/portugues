// Un solo nombre para cada norma. El material las escribe de varias maneras.
const DISTINTOS = {
  '-ón/-o->-ão': '-ón → -ão',
  '-án->-ão': '-an → -ão',
  '-tad->-dade': '-dad → -dade',
  '-ct->-t': 'ct → t',
  '-ct->-it': 'ct → it',
};
const IGUALES = [
  'ue->o', 'ie->e', 'e->ei', '-ción->-ção', 'ch->it', 'j->lh', 'll->ch', '-ón->-ão', '-ble->-vel', 'o->ou', 'pl->pr', '-aje->-agem',
  'j->ix', '-dad->-dade', 'h->f', '-ana->-ã', '-an->-ão', 'll->lh', 'll->l', '-mbre->-mbro', '-mbre->-mem', '-mbre->-me', '-ano->-ão',
  'j->x', '-ce->-cei', 'ch->t', 'l->r', '-en->-em', '-en->-e', 'ct->t', 'ct->ut', 'ñ->nh', '-aje->-ágio', '-ero->-eiro',
];
const NOMBRES = new Map([...IGUALES.map((n) => [n, n.replace('->', ' → ')]), ...Object.entries(DISTINTOS)]);
export const NORMAS = new Set(NOMBRES.values());

/** Página de normas del material a la que corresponde cada nombre. */
const DE_PAGINA = {
  n01: 'ue → o', n02: 'ie → e', n03: '-ción → -ção', n04: '-dad → -dade', n05: 'ch → it',
  n06: 'h → f', n07: 'll → ch', n08: 'j → lh', n09: 'ñ → nh', n10: '-ble → -vel', n11: '-aje → -agem', n12: '-ero → -eiro',
};

/** Nombres unificados. Una palabra puede seguir dos normas, separadas por coma. */
export function nombresDeNorma(texto) {
  return texto.split(',').map((n) => n.trim()).filter(Boolean).map((n) => {
    const nombre = NOMBRES.get(n);
    if (!nombre) throw new Error(`Norma sin nombre conocido: "${n}". Se añade en scripts/normas.mjs`);
    return nombre;
  });
}

export function nombreDePagina(id) {
  if (!DE_PAGINA[id]) throw new Error(`La norma ${id} no tiene nombre. Se añade en scripts/normas.mjs`);
  return DE_PAGINA[id];
}
