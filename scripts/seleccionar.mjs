/**
 * De todo lo convertido, lo que va en la app: hasta el punto que se diga, lo elegido a mano y lo que ya se publicó.
 * Lo que está en la app y no sale del material se queda como estaba.
 */
export function seleccionar(todo, actual, { palabrasHastaPunto, palabras, normas, gramatica }, registro) {
  const elegidas = new Set(todo.palabras.filter((p) => Number(p.punto) <= palabrasHastaPunto || palabras.includes(p.id) || registro.has(p.id)).map((p) => p.id));
  const van = {
    palabras: todo.palabras.filter((p) => elegidas.has(p.id)),
    ejemplos: todo.ejemplos.filter((e) => elegidas.has(e.palabra)),
    verbos: todo.verbos.filter((v) => elegidas.has(v.palabra)),
    conjugaciones: todo.conjugaciones.filter((v) => elegidas.has(v.palabra)),
    normas: todo.normas.filter((n) => normas.includes(n.id) || registro.has(n.id)),
    gramatica: todo.gramatica.filter((g) => gramatica.includes(g.id) || registro.has(g.id)),
  };
  const conEstrellas = new Set([...van.verbos, ...van.gramatica].map((f) => f.id));
  van.huecos = todo.huecos.filter((h) => conEstrellas.has(h.elemento));
  van.usos = todo.usos;
  van.construcciones = todo.construcciones;
  van.expresiones = todo.expresiones.filter((e) => Number(e.punto) <= palabrasHastaPunto || registro.has(e.id));
  van.textos = todo.textos.filter((x) => Number(x.punto) <= palabrasHastaPunto || registro.has(x.id));
  van.dichos = todo.dichos.filter((f) => van.textos.some((x) => x.id === f.texto));
  const nuevo = Object.fromEntries(Object.entries(van).map(([tabla, filas]) => {
    const nuevas = new Map(filas.map((f) => [f.id, f]));
    const yaEstaban = actual[tabla].map((f) => {
      const n = nuevas.get(f.id);
      nuevas.delete(f.id);
      // El orden y si está retirada se deciden aquí, no en el material.
      return n ? { ...n, estado: f.estado, ...(f.orden ? { orden: f.orden } : {}) } : f;
    });
    return [tabla, [...yaEstaban, ...nuevas.values()]];
  }));
  let ultimo = Math.max(0, ...nuevo.palabras.map((p) => Number(p.orden ?? 0)));
  nuevo.palabras = nuevo.palabras.map((p) => (p.orden ? p : { ...p, orden: String(++ultimo) }));
  return nuevo;
}
