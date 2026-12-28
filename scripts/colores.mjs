// Un color solo puede estar en una variable (--nombre) de la hoja de estilos.
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color-mix)a?\(|\b(?:white|black|red|green|blue|yellow|orange|gr[ae]y|pink|purple|brown)\b/i;

/** Declaraciones con un color o un texto suelto, con su línea. */
export function sueltos(css) {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const malos = [];
  for (const { 0: todo, 1: propiedad, 2: valor, index } of sinComentarios.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
    const linea = sinComentarios.slice(0, index).split('\n').length;
    if (!propiedad.startsWith('--') && COLOR.test(valor.replace(/var\([^)]*\)/g, ''))) malos.push(`línea ${linea}: color suelto en "${todo.trim()}"`);
    if (propiedad === 'content' && /\p{L}/u.test(valor)) malos.push(`línea ${linea}: texto suelto en "${todo.trim()}"`);
  }
  return malos;
}
