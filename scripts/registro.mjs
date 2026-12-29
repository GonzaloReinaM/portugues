// Registro de ids publicados: qué es cada id. Un id no puede pasar a ser otra cosa, porque el progreso guardado va con él.
export const FICHERO = 'content/ids-publicados.txt';

/** Lo que identifica a cada fila. Traducciones y explicaciones se pueden corregir sin tocar el registro. */
const IDENTIDAD = { palabras: 'pt', verbos: 'verbo', conjugaciones: 'verbo', normas: 'regla', ejemplos: 'palabra', gramatica: 'titulo', huecos: 'respuesta', usos: 'titulo', construcciones: 'patron', expresiones: 'pt', textos: 'titulo', dichos: 'texto' };

export function leerRegistro(texto) {
  return new Map(texto.split('\n').filter(Boolean).map((l) => {
    const corte = l.indexOf(',');
    return corte < 0 ? [l, ''] : [l.slice(0, corte), l.slice(corte + 1)];
  }));
}

export const escribirRegistro = (registro) => [...registro].map(([id, que]) => `${id},${que}\n`).join('');

/** Id y significado de todas las filas del contenido, también las retiradas. */
export function identidades(tablas) {
  return new Map(Object.entries(tablas).flatMap(([n, filas]) => filas.map((f) => [f.id, f[IDENTIDAD[n]]])));
}

/** Compara el contenido con el registro, y el registro con el último publicado. */
export function comprobarRegistro(tablas, registro, publicado = new Map()) {
  const actuales = identidades(tablas);
  const errores = [];
  for (const id of new Set([...publicado.keys(), ...registro.keys()])) {
    if (!actuales.has(id)) errores.push(`Ha desaparecido el id ${id}. No se borra, se marca como retirada`);
    else if (!registro.has(id)) errores.push(`El id ${id} ya estaba publicado y falta en ${FICHERO}`);
  }
  for (const [id, que] of actuales) {
    if (!registro.has(id)) {
      if (!publicado.has(id)) errores.push(`El id ${id} (${que}) es nuevo. Se apunta con: npm run registrar`);
    } else if (registro.get(id) !== que) errores.push(`El id ${id} era "${registro.get(id)}" y ahora es "${que}". Un id no cambia de palabra`);
  }
  return errores;
}
