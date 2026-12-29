import { cambiosDeFrase } from '../../core/contestar-frase';
import { empezarTanda, type Cambios } from '../../core/contestar';
import { retomar } from '../../core/orden';
import type { Pregunta } from '../../core/preguntas';
import { aMedias, largo, LEER, marcadasEn, pasosDe, reabrir, type Frase, type Texto } from '../../core/textos';
import type { Contenido, Palabra, Respuesta, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas, Tocado } from '../../ui/ficha';
import { abrirBorrador } from './borrador';
import { crearCabecera, pausar } from './cabecera';
import { conversacion } from './conversacion';
import { finDeTanda } from './fin';
import { deLoLeido, marcasDe, preguntarFrase, type Leido } from './frase';
import { lectura } from './lectura';
import { panelDe, type Tocar } from './trozos';

interface Entorno {
  texto: Texto;
  /** `leer`, del portugués al español. */
  fase?: string | undefined;
  /** Las palabras del curso, como se preguntan. */
  preguntas: readonly Pregunta[];
  parejas: Contenido['parejas'];
  almacen: Almacen;
  fichas: Fichas;
  nota: HTMLElement;
  delante: (id?: string) => void;
  salir: () => void;
  lista: () => void;
  /** El mismo texto, para escribirlo en portugués. */
  traducir: () => void;
  /** Repasa escribiendo las palabras que se marcaron. */
  repasar: (ids: string[]) => void;
  alFallar: (e: unknown) => void;
}

/** Un texto o un chat, por partes. Sigue por donde se dejara. */
export async function pantallaTexto(entorno: Entorno): Promise<HTMLElement> {
  const { texto, fase, almacen, fichas, alFallar } = entorno;
  const esChat = texto.tipo === 'chat';
  const pasos = pasosDe(texto, fase);
  const caja = el('section', { className: esChat ? 'ejercicio chat' : 'ejercicio' });
  const cabecera = crearCabecera(entorno.nota, entorno.salir, fase === LEER ? undefined : () => tanda.posicion / tanda.cola.length);
  const [tandas, valen] = await Promise.all([almacen.tandas(), almacen.valen()]);
  const { id, fecha } = almacen.origen(__VERSION__);
  const dejada = aMedias(tandas, texto.id, fase);
  let tanda: Tanda = dejada ? retomar(reabrir(dejada, fecha), pasos)
    : { ...empezarTanda(id, esChat ? 'chats' : 'textos', pasos.map((p) => p.id), fecha), material: texto.id, ...(fase && { fase }) };
  await almacen.abrirTanda(tanda);

  let borrador: Awaited<ReturnType<typeof abrirBorrador>> | undefined;
  const guardada = (cambio: Cambios): void => {
    borrador?.cerrar();
    ({ tanda } = cambio);
    if (cambio.vale) valen.push(cambio.vale);
  };
  const respuestaDe = ({ id: elemento, es, pt }: Frase, escrito: string, resultado: Respuesta['resultado']): Respuesta =>
    ({ ...almacen.origen(__VERSION__), ejercicio: tanda.ejercicio, elemento, es, escrito, buena: pt, resultado });

  /** Una que se tocó no se da por sabida aunque vuelva a salir. */
  const tocadas = new Set<string>();
  const pintar = (): void => { parte().catch(alFallar); };

  async function parte(): Promise<void> {
    const paso = pasos.find((p) => p.id === tanda.cola[tanda.posicion]);
    entorno.delante(paso?.id);
    if (!paso) {
      await acabar();
      return;
    }
    const n = tanda.cola.length - tanda.posicion;
    const quedan = t(n === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n });
    const { leidas, escribe } = paso;
    const suyo = await abrirBorrador(almacen, [texto.id, fase, paso.id].join(' '), alFallar);
    borrador = suyo;
    for (const p of suyo.tocadas) tocadas.add(p);
    const leido: Leido = {
      palabras: [...new Map(leidas.flatMap((f) => f.entera.palabras).map((p) => [p.id, p])).values()], tocadas, noSabidas: new Set(suyo.noSabidas),
      repintar: () => {
        for (const b of caja.querySelectorAll<HTMLElement>('.leyendo .palabra')) b.classList.toggle('marcada', leido.noSabidas.has(b.dataset['de'] ?? ''));
        suyo.apuntar({ noSabidas: [...leido.noSabidas] });
      },
    };
    const tocar: Tocar = (p, tocado) => { preguntarSiLaSabia(p, tocado, leido); };
    const charla = esChat ? [conversacion(texto.frases, leidas.at(-1) ?? escribe, new Set(leidas), { fichas, tocar, suyo: loEscrito, alFallar })] : [];
    if (escribe) {
      const [arriba, formulario] = preguntarFrase(escribe, escribe.entera, {
        quedan, cabecera, almacen, valen, parejas: entorno.parejas, fichas, alFallar, tanda, leido, guardada, seguir: pintar,
        borrador: suyo,
        respuestaDe: (escrito, resultado) => respuestaDe(escribe, escrito, resultado),
      });
      caja.replaceChildren(arriba, ...charla, formulario);
    } else caja.replaceChildren(cabecera(esChat ? quedan : t('textos.palabras', { n: largo(texto) }), el('h1', { textContent: texto.titulo })), ...(esChat ? charla : []), ...leer(leidas, leido, tocar));
    if (leido.noSabidas.size) leido.repintar();
    if (escribe || esChat) return;
    if (suyo.donde) requestAnimationFrame(() => { scrollTo(0, suyo.donde); });
    const seguir = new AbortController();
    addEventListener('scrollend', () => {
      if (caja.isConnected && tanda.cola[tanda.posicion] === paso.id) suyo.apuntar({ donde: scrollY });
      else seguir.abort();
    }, { signal: seguir.signal });
  }

  /** Al tocar una palabra leída se ve qué es, y se dice si no se sabía. */
  function preguntarSiLaSabia(p: Palabra, tocado: Tocado, leido: Leido): void {
    const { noSabidas } = leido;
    tocadas.add(p.id);
    borrador?.apuntar({ tocadas: [...tocadas] });
    panelDe(fichas, p, tocado, {
      motivos: ['no-la-sabia'], marcada: noSabidas.has(p.id) ? 'no-la-sabia' : undefined, bien: t('leer.sabia'),
      marcar: (m) => {
        if (m) noSabidas.add(p.id);
        else noSabidas.delete(p.id);
        leido.repintar();
        fichas.cerrar();
        leido.alMarcar?.(p.id);
      },
    });
  }

  /** Lo que solo se lee. */
  function leer(leidas: Frase[], leido: Leido, tocar: Tocar): Node[] {
    const seguir = boton(t(esChat ? 'ejercicio.siguiente' : 'leer.terminar'), () => {
      if (seguir.disabled) return;
      seguir.disabled = true;
      pasar(leidas, leido).catch((e: unknown) => { seguir.disabled = false; alFallar(e); });
    }, 'uno');
    pausar([seguir]);
    return [...(esChat ? [] : [el('p', { className: 'gris', textContent: t('leer.toca') }), lectura(leidas, fichas, tocar)]), el('div', { className: 'pie' }, seguir)];
  }

  async function pasar(leidas: Frase[], leido: Leido): Promise<void> {
    const ultima = leidas.at(-1);
    if (!ultima) return;
    const marcadas = marcasDe(leido);
    const respuesta = respuestaDe(ultima, '', Object.keys(marcadas).length ? 'mal' : 'bien');
    const cambio = cambiosDeFrase(respuesta, await deLoLeido(leido, almacen), tanda, { marcadas });
    await almacen.guardar(cambio);
    guardada(cambio);
    pintar();
  }

  const susRespuestas = async (elemento: string): Promise<Respuesta[]> => (await almacen.respuestasDe(elemento)).filter((r) => r.tanda === tanda.id);
  /** Lo que se escribió en vez de la buena. */
  const loEscrito = async (elemento: string): Promise<string> => {
    const escrito = (await susRespuestas(elemento)).at(-1)?.escrito;
    return escrito ? t('chat.tuyo', { escrito }) : t('chat.nada');
  };

  /** Todo entero, y lo que se ha marcado para repasarlo. */
  async function acabar(): Promise<void> {
    const [respuestas, { marcas }] = await Promise.all([Promise.all(pasos.map((p) => susRespuestas(p.id))), almacen.progreso()]);
    const marcadas = marcadasEn(tanda.id, respuestas.flat(), marcas);
    const falladas = await Promise.all(entorno.preguntas.filter((p) => marcadas.has(p.elemento)).map(async (pregunta) =>
      ({ pregunta, estado: await almacen.estado(pregunta.elemento) })));
    caja.classList.remove('chat');
    caja.replaceChildren(...finDeTanda(falladas, {
      cabecera, almacen, alFallar, volver: entorno.salir, ficha: (p) => { fichas.abrir(p.de); },
      otra: entorno.lista, textoOtra: t('textos.lista'), repasar: () => { entorno.repasar([...marcadas]); },
      ...(fase === LEER && { tras: { texto: t('leer.traducir'), hacer: entorno.traducir } }),
      entero: fase === LEER ? [] : [el('h2', { textContent: texto.titulo }), ...(esChat
        ? [conversacion(texto.frases, undefined, new Set(), { fichas, tocar: fichas.abrir, suyo: loEscrito, alFallar })]
        : texto.frases.map((f) => fichas.ejemplo(f)))],
    }));
    scrollTo(0, 0);
  }

  await parte();
  return caja;
}
