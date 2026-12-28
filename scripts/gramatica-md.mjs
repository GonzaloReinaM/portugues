// Lee las páginas de gramática del material. Una línea que no sabe leer lo para: nada se pierde en silencio.
export const sinNegrita = (s) => s.replaceAll('**', '').trim();
const celdas = (l) => l.split('|').slice(1, -1).map(sinNegrita);

function leerPagina(titulo, lineas) {
  const p = { titulo, linea: '', tablas: [], ejemplos: [], errores: [], seOye: '', notas: [], fuente: '' };
  let enErrores = false;
  let anterior = '';
  for (const l of lineas) {
    if (l.startsWith('|')) {
      // La raya va debajo de una cabecera: lo de encima empieza una tabla.
      if (/^\|[\s|:-]+\|$/.test(l)) {
        p.tablas.at(-1)?.filas.pop();
        p.tablas.push({ cabecera: celdas(anterior), filas: [] });
      } else p.tablas.at(-1)?.filas.push(celdas(l));
    } else if (l === '**Error típico**') enErrores = true;
    else if (l.startsWith('**Cómo se oye.**')) p.seOye = sinNegrita(l.slice(16));
    else if (l.startsWith('Fuente: ')) p.fuente = l.slice(8);
    else if (l.startsWith('- ')) {
      const e = enErrores ? /^- Mal: (.+?) · Bien: \*\*(.+?)\*\*(.*)$/.exec(l) : /^- \*\*(.+?)\*\*(.+)$/.exec(l);
      if (!e) throw new Error(`${titulo}: no sé leer "${l}"`);
      if (enErrores) p.errores.push({ mal: e[1], bien: e[2], nota: sinNegrita(e[3].replace(/^\. /, '')).replace(/^\.$/, '') });
      else p.ejemplos.push({ pt: e[1], es: e[2].trim() });
    } else if (!p.linea) p.linea = sinNegrita(l);
    else if (!/^[#>]|^\*(?!\*)|^\*\*[^*]+\*\*$/.test(l)) p.notas.push(sinNegrita(l));
    else throw new Error(`${titulo}: no sé leer "${l}"`);
    anterior = l;
  }
  for (const { cabecera, filas } of p.tablas) {
    const torcida = filas.find((f) => f.length !== cabecera.length);
    if (torcida) throw new Error(`${titulo}: la fila "${torcida.join(' | ')}" no tiene ${cabecera.length} columnas`);
  }
  return p;
}

/** Páginas de un fichero, por su número. */
export function leerGramatica(texto) {
  return new Map(texto.normalize('NFC').split(/^## /m).slice(1).map((trozo) => {
    const [cabeza, ...resto] = trozo.split('\n').map((l) => l.trim()).filter(Boolean);
    const [, numero, titulo] = /^(\d+)\. (.+)$/.exec(cabeza) ?? [];
    if (!numero) throw new Error(`Título de página sin número: "${cabeza}"`);
    return [Number(numero), leerPagina(titulo, resto)];
  }));
}
