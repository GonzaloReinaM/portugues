// Del contenido revisable (CSV) al que lee la app. Solo lo activo, con listas de verdad.
const lista = (texto) => texto.split('|').filter(Boolean);
const pares = (texto, separador) => lista(texto).map((p) => p.split(separador)).map(([a, b]) => [a.trim(), b.trim()]);
const conPares = (texto) => pares(texto, '=').map(([es, pt]) => ({ es, pt }));

/** No van a la app: de dónde sale cada dato y su puesto en la lista de uso. Quedan en content/. */
const sinOrigen = ({ fuente: _fuente, puesto_uso: _puesto, nota: _nota, estado: _estado, ...f }) => f;

const TABLAS = {
  palabras: ({ se_dice: seDice, ...p }) => ({
    ...p, seDice, es: lista(p.es), formas: lista(p.formas), norma: lista(p.norma), punto: Number(p.punto), orden: Number(p.orden),
    bloques: pares(p.bloques, ' = ').map(([pt, es]) => ({ pt, es })),
  }),
  ejemplos: (e) => e,
  verbos: (v) => ({ ...v, es: lista(v.es), irregular: v.irregular === 'si', punto: Number(v.punto) }),
  conjugaciones: ({ subjuntivo_pasado, subjuntivo_futuro, verbo: _verbo, revision: _revision, ...c }) => ({ ...c, 'subjuntivo-pasado': subjuntivo_pasado, 'subjuntivo-futuro': subjuntivo_futuro }),
  normas: (n) => ({ ...n, ejemplos: conPares(n.ejemplos), irregulares: conPares(n.irregulares), punto: Number(n.punto) }),
  gramatica: (g) => g,
  huecos: (h) => ({ ...h, tambien: lista(h.tambien) }),
  usos: ({ revision: _revision, ...u }) => ({ ...u, formas: lista(u.formas) }),
  construcciones: ({ revision: _revision, si_es: siEs, ...x }) => ({ ...x, siEs, pieza: x.pieza === 'si' }),
  expresiones: ({ con_quien: conQuien, dialogo_es: dialogoEs, se_dice: seDice, ...e }) => ({ ...e, conQuien, dialogoEs, seDice, punto: Number(e.punto) }),
  textos: (x) => ({ ...x, punto: Number(x.punto), nivel: Number(x.nivel), glosas: Object.fromEntries(pares(x.glosas, '=')) }),
  dichos: (f) => f,
};

export function paraLaApp(tablas) {
  const salida = Object.fromEntries(Object.entries(TABLAS).map(([n, cambiar]) =>
    [n, tablas[n].filter((f) => f.estado === 'activa').map((f) => cambiar(sinOrigen(f)))]));
  salida.palabras.sort((a, b) => a.orden - b.orden);
  const { dichos, ...resto } = salida;
  return { ...resto, textos: salida.textos.map((x) => ({ ...x, frases: dichos.filter((f) => f.texto === x.id).map(({ texto: _texto, ...f }) => f) })) };
}
