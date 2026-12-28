import { describe, expect, it } from 'vitest';
import { colorDe, contar, elegir, nivelDe, tocaCopia, type Nivel, type Que } from './elegir';
import { ponerAMano } from './estrellas';
import type { Estado, Marca, Palabra } from './tipos';

const f = (dia: number, hora = 10): string => new Date(2027, 0, dia, hora).toISOString();
const HOY = f(30, 12);
const curso = (n: number, desde = 1) => Array.from({ length: n }, (_, i) => {
  const id = `p${String(i + desde).padStart(3, '0')}`;
  return { id, pt: id, es: [`es-${id}`], punto: 1, orden: i + desde } as Palabra;
});
const estado = (id: string, mas: Partial<Estado> = {}): Estado =>
  ({ id, estrellas: 1, aMano: false, aciertoEnFrase: false, vistaEl: f(29), ...mas });
const de = (palabras: Palabra[], mas: Partial<Estado> = {}): Estado[] => palabras.map((p) => estado(p.id, mas));
const ids = (que: Que, palabras: Palabra[], estados: Estado[], marcas: Marca[] = []) =>
  elegir(que, palabras, { estados, marcas }, HOY).map((p) => p.id);

/** Cuántas flojas y cuántas nuevas salen con estas flojas y nuevas. */
function reparto(que: Que, flojas: number, nuevas: number, mas: Partial<Estado> = {}): [number, number] {
  const estados = de(curso(flojas), mas);
  const salen = ids(que, curso(flojas + nuevas), estados);
  const n = salen.filter((id) => estados.some((e) => e.id === id)).length;
  return [n, salen.length - n];
}

describe('qué entra en una tanda', () => {
  it('pidiendo unas estrellas van solo esas. Las acertadas hoy, al final, y las verdes también', () => {
    const palabras = curso(6);
    const estados = [
      estado('p001', { estrellas: 0 }), estado('p002', { ultimoAcierto: f(30) }), estado('p003'), estado('p004', { estrellas: 3, aMano: true }), estado('p005', { estrellas: 2 }),
    ];
    const con = (...niveles: Nivel[]) => elegir('seguir', palabras, { estados, marcas: [] }, HOY, niveles).map((p) => p.id);
    expect(con(1)).toEqual(['p003', 'p002']);
    expect(con(3)).toEqual(['p004']);
    expect(con('nueva')).toEqual(['p006']);
    expect(con(0, 'nueva').toSorted()).toEqual(['p001', 'p006']);
  });
  it('un verde que se ha enfriado se pide como 2', () => {
    const frio = estado('p001', { estrellas: 3, enfriaEl: f(29) });
    expect([nivelDe(undefined, HOY), nivelDe(estado('p001', { estrellas: 0 }), HOY), nivelDe(frio, HOY)]).toEqual(['nueva', 0, 2]);
  });
  it.each<[string, Que, number, number, Partial<Estado>, [number, number]]>([
    ['todo sin ver', 'seguir', 0, 100, {}, [0, 10]],
    ['40 flojas de ayer y 100 nuevas', 'seguir', 40, 100, {}, [7, 3]],
    ['4 flojas y 100 nuevas', 'seguir', 4, 100, {}, [4, 6]],
    ['40 flojas y ninguna nueva', 'seguir', 40, 0, {}, [10, 0]],
    ['8 flojas y una nueva', 'seguir', 8, 1, {}, [8, 1]],
    ['10 flojas acertadas hoy y 100 nuevas', 'seguir', 10, 100, { ultimoAcierto: f(30) }, [0, 10]],
    ['10 flojas acertadas hoy y ninguna nueva', 'seguir', 10, 0, { ultimoAcierto: f(30) }, [0, 0]],
    ['10 flojas acertadas hoy, al repasar', 'flojas', 10, 100, { ultimoAcierto: f(30) }, [10, 0]],
    ['una estrella, acertadas ayer', 'seguir', 5, 100, { ultimoAcierto: f(29) }, [5, 5]],
    ['dos estrellas, acertadas hace dos días: descansan', 'seguir', 5, 100, { estrellas: 2, ultimoAcierto: f(28) }, [0, 10]],
    ['dos estrellas, acertadas hace tres días', 'seguir', 5, 100, { estrellas: 2, ultimoAcierto: f(27) }, [5, 5]],
    ['dos estrellas, acertadas hace dos días y falladas ayer', 'seguir', 5, 100, { estrellas: 2, ultimoAcierto: f(28), ultimoFallo: f(29) }, [5, 5]],
    ['las que descansan completan la tanda si no hay nuevas', 'seguir', 5, 2, { estrellas: 2, ultimoAcierto: f(28) }, [5, 2]],
    ['al repasar flojas no descansa ninguna', 'flojas', 5, 100, { estrellas: 2, ultimoAcierto: f(28) }, [5, 0]],
    ['una floja fallada hoy y 100 nuevas', 'seguir', 1, 100, { ultimoFallo: f(30) }, [1, 9]],
    ['solo nuevas', 'nuevas', 40, 100, {}, [0, 10]],
    ['solo nuevas y quedan 4', 'nuevas', 40, 4, {}, [0, 4]],
  ])('%s', (_que, que, flojas, nuevas, mas, sale) => { expect(reparto(que, flojas, nuevas, mas)).toEqual(sale); });

  it('una verde ganada hace 22 días entra como floja, y a mano no entra nunca', () => {
    const [una] = curso(1);
    const verde = estado('p001', { estrellas: 3, enfriaEl: f(29) });
    expect(ids('seguir', una ? [una] : [], [verde])).toEqual(['p001']);
    expect(ids('flojas', una ? [una] : [], [ponerAMano('p001', { ...verde, vistaEl: f(-300) }, 3)])).toEqual([]);
  });
  it('dos con la misma traducción no van juntas', () => {
    const [oi, ola, copo] = curso(3).map((p, i) => ({ ...p, es: i < 2 ? ['hola'] : ['vaso'] }));
    if (!oi || !ola || !copo) throw new Error('falta algo');
    expect(ids('nuevas', [oi, ola, copo], [])).toEqual(['p001', 'p003']);
    expect(ids('seguir', [oi, ola, copo], [estado('p002')])).toEqual(['p002', 'p003']);
  });
  it('una que ya no está en el curso no entra ni da error', () => {
    expect(ids('flojas', curso(1), [estado('p001'), estado('retirada')])).toEqual(['p001']);
  });
  it('primero las mal escritas la última vez, luego las más antiguas y, si empatan, las de menos estrellas', () => {
    const marca = (elemento: string, fecha: string) => ({ elemento, fecha, propuesto: 'mal-escrita' }) as Marca;
    const estados = [
      estado('p001', { estrellas: 2, vistaEl: f(20) }), estado('p002', { estrellas: 0, vistaEl: f(20, 18) }),
      estado('p003', { vistaEl: f(10) }), estado('p004', { ultimoFallo: f(29) }),
      // Mal escrita, pero acertada después.
      estado('p005', { ultimoFallo: f(28), ultimoAcierto: f(29) }),
    ];
    expect(ids('flojas', curso(5), estados, [marca('p004', f(29)), marca('p005', f(28)), marca('p001', f(19))]))
      .toEqual(['p004', 'p003', 'p002', 'p001', 'p005']);
  });
  it('las nuevas van por punto y por orden, repartidas entre las flojas', () => {
    const nuevas = curso(4, 50).reverse().map((p) => ({ ...p, punto: p.id === 'p050' ? 2 : 1 }));
    expect(ids('nuevas', nuevas, [])).toEqual(['p051', 'p052', 'p053', 'p050']);
    const mezcla = ids('seguir', [...curso(7), ...nuevas], de(curso(7)));
    expect(mezcla.map((id) => Number(id > 'p049')).join('')).toBe('0010010010');
  });
});

describe('colores', () => {
  it('cuenta cada palabra una vez, y la enfriada como amarilla', () => {
    const estados = [
      estado('p001', { estrellas: 0 }), estado('p002'), estado('p003', { estrellas: 2 }),
      estado('p004', { estrellas: 3, enfriaEl: f(40) }), estado('p005', { estrellas: 3, enfriaEl: f(29) }), estado('retirada'),
    ];
    expect(contar(curso(7), estados, HOY)).toEqual({ rojo: 1, amarillo: 3, verde: 1, gris: 2 });
    expect(colorDe(undefined, HOY)).toBe('gris');
  });
});

describe('recordar la copia', () => {
  it.each<[string, Estado[], string | undefined, boolean]>([
    ['sin haber practicado', [], undefined, false],
    ['nunca bajada y practicando desde hace 7 días', [estado('p001', { primerAcierto: f(23) })], undefined, true],
    ['nunca bajada y practicando desde ayer', [estado('p001')], undefined, false],
    ['bajada hace 7 días y practicado después', [estado('p001')], f(23), true],
    ['bajada hace 6 días', [estado('p001')], f(24), false],
    ['bajada hace 10 días y sin practicar después', [estado('p001', { vistaEl: f(19) })], f(20), false],
  ])('%s', (_que, estados, ultima, toca) => { expect(tocaCopia(estados, ultima, HOY)).toBe(toca); });
});
