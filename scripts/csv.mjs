// Lector de CSV con comillas (RFC 4180).
export function leerCsv(texto) {
  const filas = [[]];
  let campo = '';
  let entreComillas = false;
  const s = texto.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (entreComillas) {
      if (c !== '"') campo += c;
      else if (s[i + 1] === '"') { campo += '"'; i++; }
      else entreComillas = false;
    } else if (c === '"') entreComillas = true;
    else if (c === ',') { filas.at(-1).push(campo); campo = ''; }
    else if (c === '\n') { filas.at(-1).push(campo); campo = ''; filas.push([]); }
    else campo += c;
  }
  if (campo !== '' || filas.at(-1).length > 0) filas.at(-1).push(campo);
  else filas.pop();
  const [cabecera, ...resto] = filas;
  return resto.map((f, n) => {
    if (f.length !== cabecera.length) throw new Error(`Fila ${n + 2}: ${f.length} columnas y esperaba ${cabecera.length}`);
    return Object.fromEntries(cabecera.map((k, j) => [k, f[j].trim().normalize('NFC')]));
  });
}

/** Escribe las filas con las columnas en el orden dado. Lo lee igual `leerCsv`. */
export function escribirCsv(columnas, filas) {
  const celda = (v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  return [columnas, ...filas.map((f) => columnas.map((c) => String(f[c] ?? '')))].map((f) => f.map(celda).join(',')).join('\n') + '\n';
}
