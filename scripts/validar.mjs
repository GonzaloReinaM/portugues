// Comprueba el contenido. Devuelve la lista de errores en español.
const OBLIGATORIAS = {
  palabras: ['es', 'pt', 'punto'],
  normas: ['regla', 'explicacion'],
  ejemplos: ['palabra', 'pt', 'es'],
  verbos: ['es', 'pt', 'eu', 'voce', 'nos', 'voces', 'punto'],
  gramatica: ['titulo', 'linea', 'tabla', 'punto'],
};

export const TABLAS = Object.keys(OBLIGATORIAS);

export function validar(tablas, idsPublicados) {
  const errores = [];
  const vistos = new Set();
  for (const [nombre, filas] of Object.entries(tablas)) {
    filas.forEach((f, n) => {
      const donde = `${nombre}.csv, fila ${n + 2}`;
      for (const k of ['id', ...OBLIGATORIAS[nombre]]) if (!f[k]) errores.push(`${donde}: falta "${k}"`);
      if (!['activa', 'retirada'].includes(f.estado)) errores.push(`${donde}: estado desconocido "${f.estado}"`);
      if (vistos.has(f.id)) errores.push(`${donde}: id repetido ${f.id}`);
      vistos.add(f.id);
    });
  }
  const activos = (nombre) => new Set((tablas[nombre] ?? []).filter((f) => f.estado === 'activa').map((f) => f.id));
  const normas = activos('normas');
  const palabras = activos('palabras');
  for (const p of tablas.palabras ?? []) {
    if (p.norma && !normas.has(p.norma)) errores.push(`${p.id}: la norma ${p.norma} no existe`);
  }
  for (const e of tablas.ejemplos ?? []) {
    if (e.estado === 'activa' && !palabras.has(e.palabra)) errores.push(`${e.id}: la palabra ${e.palabra} no existe`);
  }
  for (const id of idsPublicados) {
    if (!vistos.has(id)) errores.push(`Ha desaparecido el id ${id}. No se borra, se marca como retirada`);
  }
  return errores;
}
