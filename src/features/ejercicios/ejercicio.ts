import { cambiosDe, empezarTanda, type Arreglo } from '../../core/contestar';
import { recordando, type Detector } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { siguienteNivel, type Estrellas } from '../../core/estrellas';
import type { Que } from '../../core/elegir';
import { MEMORIZAR } from '../../core/ajustes';
import { ordenar, pasoDe, retomar } from '../../core/orden';
import { laMasAntigua, tocan, type Modo, type Pregunta } from '../../core/preguntas';
import { detalleDe, traduccion } from '../../core/texto';
import type { Estado, MotivoDeFallo, Palabra, Respuesta, Tanda, Vale } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { puntos } from '../../ui/puntos';
import { filaTeclas } from '../../ui/teclas';
import { crearCabecera, pausar } from './cabecera';
import { correccion } from './correccion';
import { cuatro } from './cuatro';
import { finDeTanda, sinNada } from './fin';
import { mandos } from './mandos';
import { ver as ensenarAntes } from './ver';

interface Entorno {
  modo: Modo;
  preguntas: Pregunta[];
  palabras: Palabra[];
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
  alFallar: (e: unknown) => void;
}

/** Una respuesta dada, con lo que había antes de darla. */
interface Contestada {
  respuesta: Respuesta;
  motivo: MotivoDeFallo | undefined;
  previo: Estado | undefined;
  tanda: Tanda;
}

export async function pantallaEjercicio(entorno: Entorno): Promise<HTMLElement> {
  const { modo, preguntas, palabras, diccionario, detectar, almacen, fichas, alFallar } = entorno;
  const caja = el('section', { className: 'ejercicio' });
  const cabecera = crearCabecera(entorno.nota, entorno.salir);
  /** De una retomada no se sabe cómo se eligió. */
  const queSeguir: Que = typeof entorno.que === 'string' ? entorno.que : 'seguir';
  /** Solo avanza cuando la respuesta ya está guardada. */
  let tanda = empezarTanda('', 'escribir', [], '');
  let valen: Vale[] = [];
  /** Las que ya no hace falta enseñar: tienen estrellas o se acaban de enseñar. */
  let vistas = new Set<string>();

  async function leer(): ReturnType<Almacen['progreso']> {
    const progreso = await almacen.progreso();
    valen = progreso.valen;
    vistas = new Set(progreso.estados.map((e) => e.id));
    return progreso;
  }

  /** De cada palabra o estructura que toca, la pregunta que hace más que no sale. */
  async function lasQueTocan(elementos: string[]): Promise<Pregunta[]> {
    const suyas = elementos.map(async (id) => laMasAntigua(preguntas.filter((p) => p.elemento === id), await almacen.respuestasDe(id)));
    return (await Promise.all(suyas)).filter((p) => p !== undefined);
  }

  /** Una tanda nueva con las que tocan o, al repasar, con las que se digan. Lo fallado se repasa siempre escribiendo. */
  async function empezar(que: Que, cuales?: Pregunta[]): Promise<void> {
    const progreso = await leer();
    const { id, fecha } = almacen.origen(__VERSION__);
    const elegidas = cuales ?? await lasQueTocan(tocan(modo, que, preguntas, progreso, fecha));
    if (!elegidas.length) {
      const hayFlojas = que !== 'flojas' && tocan('escribir', 'flojas', preguntas, progreso, fecha).length > 0;
      caja.replaceChildren(...sinNada(t(`nada.${modo === 'escribir' ? que : modo}`), cabecera, entorno.salir, hayFlojas ? () => { empezar('flojas').catch(alFallar); } : undefined));
      return;
    }
    const memorizando = modo === 'memorizar' && !cuales;
    tanda = empezarTanda(id, modo === 'memorizar' && cuales ? 'escribir' : modo, ordenar(elegidas, vistas).map((p) => p.id), fecha,
      memorizando ? 'rondas' : cuales && 'repaso');
    // Las que ya se conocen algo se saltan el test.
    const conocidas = memorizando ? progreso.estados.filter((e) => e.estrellas > 0 && tanda.cola.includes(e.id)) : [];
    tanda.aciertos = Object.fromEntries(conocidas.map((e) => [e.id, MEMORIZAR.test]));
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
    } else if (tanda.fase === 'rondas' && aciertos < MEMORIZAR.test) {
      caja.replaceChildren(...cuatro({
        pregunta, palabras, quedan, cabecera, alFallar, delPortugues: aciertos === 0, seguir: pintar, guardar: (elegida) => guardarElegida(pregunta, elegida),
      }));
    } else preguntar(pregunta, quedan);
  }

  /** En las rondas las palabras vuelven, así que se cuentan las sabidas y no las preguntas. */
  function cuantasSabidas(): string {
    const total = new Set(tanda.cola).size;
    return t('ejercicio.sabidas', { total, n: Object.values(tanda.aciertos).filter((a) => a >= MEMORIZAR.sabida).length });
  }

  const respuestaDe = (p: Pregunta, escrito: string, resultado: Respuesta['resultado']): Respuesta => ({
    ...almacen.origen(__VERSION__), ejercicio: tanda.ejercicio, elemento: p.elemento, ...(p.hueco && { frase: p.id }),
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
    // Una que ya no esté en el curso se salta.
    const falladas = preguntas.filter((p) => tanda.falladas.includes(p.id));
    const lista = await Promise.all(falladas.map(async (pregunta) => ({ pregunta, estado: await almacen.estado(pregunta.elemento) })));
    caja.replaceChildren(...finDeTanda(lista, {
      cabecera, almacen, alFallar, volver: entorno.salir,
      ficha: (p) => { fichas.abrir(p.de); },
      repasar: () => { empezar(queSeguir, falladas).catch(alFallar); },
      otra: () => { empezar(queSeguir).catch(alFallar); },
    }));
  }

  function preguntar(pregunta: Pregunta, quedan: string): void {
    const { palabra, elemento, hueco } = pregunta;
    const corregir = (texto: string) => recordando(detectar, valen, texto, palabra, pregunta.hueco ? pregunta.id : palabra.id);
    const campo = el('input', {
      type: 'text', lang: 'pt-BR', autocomplete: 'off', spellcheck: false,
      ariaLabel: t('ejercicio.empezar'), placeholder: t('ejercicio.empezar'),
    });
    campo.setAttribute('autocorrect', 'off');
    campo.setAttribute('autocapitalize', 'none');
    const teclas = filaTeclas(campo);
    const salida = el('div', { role: 'status' });
    const noSe = boton(t('ejercicio.nose'), () => { contestar(true); });
    const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.comprobar') });
    // El campo sigue activo al comprobar, y así en un acierto el teclado no se cierra.
    ok.onmousedown = (e) => { e.preventDefault(); };
    const acciones = el('div', { className: 'acciones' }, noSe, ok);
    const formulario = el('form', { className: 'pregunta' }, campo, teclas, salida, acciones);
    /** Lo contestado y cómo estaba todo antes. Sin ello, aún se está preguntando. */
    let contestada: Contestada | undefined;
    let arreglo: Arreglo = {};
    let estrellas: Estrellas | undefined;
    /** Se ha pulsado «se me fue el dedo» y se está escribiendo otra vez. */
    let reescribiendo = false;

    /** Guarda lo que cambie y solo entonces lo enseña. */
    async function guardar(c: Contestada, nuevo?: Arreglo): Promise<void> {
      const cambio = cambiosDe(c.respuesta, c.motivo, c.previo, c.tanda, nuevo);
      await almacen.guardar(cambio);
      tanda = cambio.tanda;
      vistas.add(elemento);
      valen = [...valen.filter((v) => v.id !== c.respuesta.id), ...(cambio.vale ? [cambio.vale] : [])];
      contestada = c;
      arreglo = nuevo ?? {};
      reescribiendo = false;
      estrellas = cambio.estados[0]?.estrellas ?? c.previo?.estrellas;
      ensenar(c);
    }

    function ensenar(c: Contestada): void {
      const { reescrito } = arreglo;
      const cuenta = reescrito && (arreglo.vale || reescrito.resultado !== 'mal') ? reescrito.texto : c.respuesta.escrito;
      const vista = corregir(cuenta);
      // En un acierto el campo se queda, sin verse, para que siga el teclado. En un fallo se quita y se cierra.
      if (vista.resultado === 'mal') campo.remove();
      else campo.classList.add('fantasma');
      teclas.hidden = true;
      noSe.hidden = true;
      acciones.classList.add('pie');
      const lasSuyas = puntos(estrellas, () => { cambiar({ ...arreglo, estrellas: siguienteNivel(estrellas) }); });
      lasSuyas.onmousedown = (e) => { e.preventDefault(); };
      salida.replaceChildren(
        ...correccion(vista, pregunta, diccionario, fichas, lasSuyas),
        ...mandos(vista, c.motivo, arreglo, cambiar, reescribir));
      ok.textContent = t('ejercicio.siguiente');
    }

    function reescribir(): void {
      if (ok.disabled) return;
      reescribiendo = true;
      campo.value = '';
      campo.classList.remove('fantasma');
      formulario.prepend(campo);
      teclas.hidden = false;
      acciones.classList.remove('pie');
      salida.replaceChildren();
      ok.textContent = t('ejercicio.comprobar');
      pausar([ok]);
      campo.focus();
    }

    /** Mientras guarda no se puede tocar nada más. Si falla, lo dice y todo sigue como estaba. */
    function esperar(trabajo: Promise<void>, alAcabar: () => void): void {
      ok.disabled = true;
      noSe.disabled = true;
      salida.querySelector('.error')?.remove();
      trabajo
        .catch((e: unknown) => {
          // Si ya se ha salido, se dice en la pantalla en la que se esté.
          if (!caja.isConnected) alFallar(e);
          if (contestada && !reescribiendo) ensenar(contestada);
          salida.append(el('p', { className: 'error', textContent: t('error.guardar', { detalle: detalleDe(e) }) }));
        })
        .finally(alAcabar);
    }
    const conPausa = (): void => { pausar([ok, noSe], () => { if (contestada && !campo.isConnected) ok.focus(); }); };

    function contestar(enBlanco: boolean): void {
      if (ok.disabled) return;
      esperar((async () => {
        const escrito = enBlanco ? '' : campo.value;
        const { resultado, motivo } = corregir(escrito);
        await guardar({ respuesta: respuestaDe(pregunta, escrito, resultado), motivo, previo: await almacen.estado(elemento), tanda });
      })(), conPausa);
    }

    function cambiar(nuevo: Arreglo): void {
      if (ok.disabled || !contestada) return;
      esperar(guardar(contestada, nuevo), () => {
        ok.disabled = false;
        // Lo que se ha tocado se pinta de nuevo y pierde el foco. Así Intro sigue pasando a la siguiente.
        if (!campo.isConnected) ok.focus();
      });
    }

    /** Sin escribir nada vuelve a la corrección, y aún se puede reescribir. */
    function comprobarReescrita(c: Contestada): void {
      if (ok.disabled) return;
      const texto = campo.value.trim();
      const reescrito = { texto, resultado: corregir(texto).resultado };
      esperar(guardar(c, texto ? { ...arreglo, reescrito } : arreglo), conPausa);
    }

    formulario.onsubmit = (e) => {
      e.preventDefault();
      if (!contestada) contestar(false);
      else if (reescribiendo) comprobarReescrita(contestada);
      else if (!ok.disabled) pintar();
    };

    caja.replaceChildren(
      hueco
        ? cabecera(quedan, el('p', { textContent: traduccion(palabra) }), el('h1', { lang: 'pt-BR', textContent: hueco.join(t('ejercicio.hueco')) }))
        : cabecera(quedan, el('h1', { textContent: traduccion(palabra) }), el('p', { textContent: palabra.pista })),
      formulario,
    );
    pausar([ok, noSe]);
    queueMicrotask(() => { campo.focus(); });
  }

  const { que } = entorno;
  if (typeof que === 'string') await empezar(que);
  else await seguirCon(que);
  return caja;
}
