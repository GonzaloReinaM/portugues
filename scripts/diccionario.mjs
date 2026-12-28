// El diccionario del buscador, sin las palabras que ya están en el curso. Cómo se hacen los CSV lo dice diccionario.py.
const lista = (texto) => texto.split('|').filter(Boolean);

export function diccionarioParaLaApp(entradas, formasEs, palabras) {
  const vistas = new Set();
  for (const { pt, es } of entradas) {
    if (!pt || !lista(es).length) throw new Error(`diccionario.csv: "${pt}" no tiene traducción`);
    if (vistas.has(pt)) throw new Error(`diccionario.csv: "${pt}" sale dos veces`);
    vistas.add(pt);
  }
  const delCurso = new Set(palabras.map((p) => p.pt));
  return {
    entradas: entradas.filter((e) => !delCurso.has(e.pt)).map(({ pt, es, formas }) => ({ pt, es: lista(es), formas: lista(formas) })),
    formas: Object.fromEntries(formasEs.map(({ lema, formas }) => [lema, lista(formas)])),
  };
}
