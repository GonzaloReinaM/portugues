import { cambiosDe, empezarTanda, type Cambios } from '../../core/contestar';
import type { Detector } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { contar, type Que } from '../../core/elegir';
import { losQueFaltan } from '../../core/flojas';
import { MEMORIZAR } from '../../core/ajustes';
import { pasoDe, retomar } from '../../core/orden';
import type { Modo, Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import type { Contenido, Palabra, Respuesta, Tanda, Vale } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { abrirBorrador } from './borrador';
import { crearCabecera } from './cabecera';
import { cuatro } from './cuatro';
import { preguntarFrase } from './frase';
import { preguntarPalabra } from './palabra';
import { finDeTanda, sinNada } from './fin';
import { nuevaTanda, type Pedido } from './tandas';
import { ver as ensenarAntes } from './ver';

interface Entorno extends Pick<Pedido, 'de' | 'filtro'> {
  modo: Modo;
  preguntas: Pregunta[];
  palabras: Palabra[];
  parejas: Contenido['parejas'];
  diccionario: Diccionario;
  detectar: Detector;
  almacen: Almacen;
  fichas: Fichas;
  /** Va arriba a la derecha, junto a Salir. */
  nota: HTMLElement;
  /** Avisa de la palabra que se tiene delante, para la nota. */
  delante: (id?: string) => void;
  salir: () => void;
  /** Qué palabras se piden o, si se dejó a medias, la tanda que se retoma. */
  que: Que | Tanda;
  /** En las normas, cuáles. */
  grupo?: string | undefined;
  /** Sigue con esas palabras en frases. */
  enFrases: (de: string[]) => void;
  flojas: () => void;
  alFallar: (e: unknown) => void;
}

export async function pantallaEjercicio(entorno: Entorno): Promise<HTMLElement> {
  const { modo, preguntas, palabras, diccionario, detectar, almacen, fichas, alFallar } = entorno;
  const caja = el('section', { className: 'ejercicio' });
  const cabecera = crearCabecera(entorno.nota, entorno.salir, () => tanda.posicion / tanda.cola.length);
  /** De una retomada no se sabe cómo se eligió. */
  const queSeguir: Que = typeof entorno.que === 'string' ? entorno.que : 'seguir';
  /** Solo avanza cuando la respuesta ya está guardada. */
  let tanda = empezarTanda('', 'escribir', [], '');
  let valen: Vale[] = [];
  /** Lo que se deja a medio escribir. Vale si es de esta tanda y de por dónde va. Si no se puede guardar, lo dirá la respuesta. */
  const borrador = await abrirBorrador(almacen, 'ejercicio', () => undefined);
  const aMedioEscribir = ({ id, posicion }: Tanda) => ({
    escrito: borrador.tanda === id && borrador.donde === posicion ? borrador.escrito : '',
    apuntar: ({ escrito }: { escrito: string }) => { borrador.apuntar({ escrito, donde: posicion, tanda: id }); },
  });
  /** Los huecos que ya han salido desde que se ha entrado. */
  const hechos = new Set<string>();
  /** Las que ya no hace falta enseñar: tienen estrellas o se acaban de enseñar. */
  let vistas = new Set<string>();

  async function leer(): ReturnType<Almacen['progreso']> {
    const progreso = await almacen.progreso();
    valen = progreso.valen;
    vistas = new Set(progreso.estados.map((e) => e.id));
    return progreso;
  }

  /** Una tanda nueva con las que tocan o, al repasar, con las que se digan. */
  async function empezar(que: Que, cuales?: Pregunta[], repaso = true): Promise<void> {
    const progreso = await leer();
    const pedido = { modo, preguntas, almacen, que, grupo: tanda.material ?? entorno.grupo, de: tanda.id ? undefined : entorno.de, filtro: entorno.filtro, progreso, vistas };
    const nueva = await nuevaTanda(pedido, cuales, repaso);
    if (!nueva) {
      const { rojo, amarillo } = contar(palabras, progreso.estados, new Date().toISOString());
      const mezcla = modo === 'escribir' || modo === 'flojas';
      const flojas = mezcla && que !== 'flojas' && !entorno.filtro && rojo + amarillo > 0;
      caja.replaceChildren(...sinNada(t(entorno.filtro ? 'libro.vacio' : `nada.${mezcla ? que : modo}`), cabecera, entorno.salir, flojas ? entorno.flojas : undefined));
      return;
    }
    tanda = nueva;
    await almacen.abrirTanda(tanda);
    pintar();
  }

  /** Sigue por donde se dejó. */
  async function seguirCon(aMedias: Tanda): Promise<void> {
    await leer();
    tanda = retomar(aMedias, preguntas);
    const yaSalieron = tanda.cola.slice(0, tanda.posicion);
    for (const p of preguntas) if (yaSalieron.includes(p.id)) vistas.add(p.elemento);
    pintar();
  }

  /** La pantalla que toca según por dónde va la tanda. */
  function pintar(): void {
    const paso = pasoDe(tanda, preguntas, vistas);
    entorno.delante(paso?.palabra.elemento);
    if (!paso) {
      acabar().catch(alFallar);
      return;
    }
    const { palabra: pregunta, ver } = paso;
    const n = tanda.cola.length - tanda.posicion;
    const quedan = tanda.fase === 'rondas' ? cuantasSabidas() : t(n === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n });
    const aciertos = tanda.aciertos[pregunta.id] ?? 0;
    if (ver) {
      caja.replaceChildren(...ensenarAntes(pregunta, diccionario, quedan, cabecera, fichas, () => {
        vistas.add(pregunta.elemento);
        pintar();
      }));
    } else if (pregunta.test || (tanda.fase === 'rondas' && aciertos < MEMORIZAR.test)) {
      caja.replaceChildren(...cuatro({
        pregunta, palabras, quedan, cabecera, alFallar, delPortugues: aciertos === 0, seguir: pintar, guardar: (elegida) => guardarElegida(pregunta, elegida),
      }));
    } else {
      const con = {
        quedan, cabecera, almacen, valen, fichas, alFallar, tanda, seguir: pintar, borrador: aMedioEscribir(tanda),
        respuestaDe: (escrito: string, resultado: Respuesta['resultado']) => respuestaDe(pregunta, escrito, resultado),
        guardada: ({ tanda: nueva, vale, respuesta }: Cambios) => {
          tanda = nueva;
          vistas.add(pregunta.elemento);
          valen = [...valen.filter((v) => v.id !== respuesta.id), ...(vale ? [vale] : [])];
        },
      };
      caja.replaceChildren(...(pregunta.entera
        ? preguntarFrase({ id: pregunta.id, pt: pregunta.palabra.pt, es: traduccion(pregunta.palabra), otras: pregunta.otras }, pregunta.entera, { ...con, parejas: entorno.parejas })
        : preguntarPalabra(pregunta, { ...con, diccionario, detectar })));
    }
  }

  /** En las rondas las palabras vuelven, así que se cuentan las sabidas y no las preguntas. */
  function cuantasSabidas(): string {
    const total = new Set(tanda.cola).size;
    return t('ejercicio.sabidas', { total, n: Object.values(tanda.aciertos).filter((a) => a >= MEMORIZAR.sabida).length });
  }

  const respuestaDe = (p: Pregunta, escrito: string, resultado: Respuesta['resultado']): Respuesta => ({
    ...almacen.origen(__VERSION__), ejercicio: p.ejercicio ?? tanda.ejercicio, elemento: p.elemento, ...(p.id !== p.elemento && !p.test && { frase: p.id }),
    es: traduccion(p.palabra), escrito, buena: p.palabra.pt, resultado,
  });

  async function guardarElegida(p: Pregunta, elegida: Palabra): Promise<void> {
    const bien = elegida.id === p.palabra.id;
    const respuesta = respuestaDe(p, elegida.pt, bien ? 'bien' : 'mal');
    const cambio = cambiosDe(respuesta, bien ? undefined : 'no-la-sabia', await almacen.estado(p.elemento), tanda);
    await almacen.guardar(cambio);
    tanda = cambio.tanda;
  }

  async function acabar(): Promise<void> {
    // Una que ya no esté en el curso se salta. Lo fallado en un test se repasa escribiendo.
    const falladas = preguntas.filter((p) => !p.test && tanda.falladas.some((x) => x === p.id || x === `${p.id}-test`));
    const lista = await Promise.all(falladas.map(async (pregunta) => ({ pregunta, estado: await almacen.estado(pregunta.elemento) })));
    for (const id of tanda.cola) hechos.add(id);
    const faltan = modo === 'flojas' ? losQueFaltan(preguntas, tanda.cola, hechos) : [];
    const conLasDemas = { texto: t('fin.pagina', { n: faltan.length }), hacer: () => { empezar(queSeguir, faltan, false).catch(alFallar); } };
    caja.replaceChildren(...finDeTanda(lista, {
      cabecera, almacen, alFallar, volver: entorno.salir,
      ficha: (p) => { fichas.abrir(p.de); },
      repasar: () => { empezar(queSeguir, falladas).catch(alFallar); },
      tras: modo === 'memorizar' && tanda.fase === 'final' ? { texto: t('fin.frases'), hacer: () => { entorno.enFrases([...new Set(tanda.cola)]); } } : faltan.length ? conLasDemas : undefined,
      otra: () => { empezar(queSeguir).catch(alFallar); },
    }));
  }

  const { que } = entorno;
  if (typeof que === 'string') await empezar(que, modo === 'escribir' && entorno.de ? preguntas.filter((p) => entorno.de?.includes(p.elemento)) : undefined);
  else await seguirCon(que);
  return caja;
}
