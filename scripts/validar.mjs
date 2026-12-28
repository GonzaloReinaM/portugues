// Comprueba el contenido. Devuelve la lista de errores en español.
export function validarPalabras(filas, idsPublicados) {
  const errores = [];
  const vistos = new Set();
  filas.forEach((f, n) => {
    const donde = `palabras.csv, fila ${n + 2}`;
    for (const k of ['id', 'es', 'pt']) if (!f[k]) errores.push(`${donde}: falta "${k}"`);
    if (!['activa', 'retirada'].includes(f.estado)) errores.push(`${donde}: estado desconocido "${f.estado}"`);
    if (vistos.has(f.id)) errores.push(`${donde}: id repetido ${f.id}`);
    vistos.add(f.id);
  });
  for (const id of idsPublicados) {
    if (!vistos.has(id)) errores.push(`Ha desaparecido el id ${id}. No se borra, se marca como retirada`);
  }
  return errores;
}
