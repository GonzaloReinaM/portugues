import { pantallaAjustes } from '../features/ajustes/ajustes';
import { pantallaEjercicio } from '../features/ejercicios/ejercicio';
import { pantallaElegir, type Eleccion } from '../features/ejercicios/elegir';
import { pantallaNormas } from '../features/ejercicios/normas';
import { pantallaOir } from '../features/ejercicios/oir';
import { pantallaTexto } from '../features/ejercicios/texto';
import { pantallaTextos } from '../features/ejercicios/textos';
import { pantallaInicio } from '../features/inicio/inicio';
import { pantallaLibro, type Vista } from '../features/libro/libro';
import { bloquesQueTocan } from '../core/bloques';
import { crearDetector } from '../core/detectar';
import type { Color, Que } from '../core/elegir';
import { crearGrande, type Grande } from '../core/buscar';
import { crearDiccionario } from '../core/diccionario';
import { FLOJAS } from '../core/elegir';
import { crearFlojas } from '../core/flojas';
import { crearMias } from '../core/mias';
import { crearNombres } from '../core/nombres';
import { crearPreguntas, cuantasHay, modoDe, type Filtro, type Modo } from '../core/preguntas';
import { paraEscuchar, type Dicha } from '../core/oir';
import { detalleDe } from '../core/texto';
import { crearTextos, LEER, pasosDe, type Texto } from '../core/textos';
import generado from '../generado/contenido.json';
import type { Contenido, Material, Tanda } from '../core/tipos';
import { t } from '../i18n/t';
import { abrirAlmacen, NoGuardado } from '../storage/db';
import '../ui/estilos.css';
import { callar } from '../ui/altavoz';
import { dibujar } from '../ui/icono';
import { boton, el } from '../ui/el';
import { crearFichas } from '../ui/ficha';
import { pantallaEmergencia } from './emergencia';
import { crearNota } from './nota';
import { actualizar, alHaberVersion, buscarVersion } from './version';

// El JSON lo escribe scripts/contenido.mjs, que ya lo ha comprobado.
const datos = generado as Contenido;

type Pantalla = 'inicio' | 'libro' | 'normas' | 'elegir' | 'textos' | 'texto' | 'oir' | 'ejercicios' | 'ajustes';

/** Una pantalla con lo que se le pide. */
interface Sitio {
  pantalla: Pantalla;
  color?: Color;
  buscando?: boolean;
  /** Qué parte del Libro. */
  por?: Vista;
  /** Las frases hechas que se practican. Sin ellas, se escucha. */
  dichas?: Dicha[];
  modo?: Modo;
  que?: Que | Tanda;
  grupo?: string;
  filtro?: Filtro;
  tipo?: Material['tipo'];
  texto?: Texto;
  /** En un texto, si es para leerlo. */
  fase?: string | undefined;
  /** Palabras recién memorizadas, para verlas en frases, o marcadas en un texto, para repasarlas. */
  de?: string[];
}

const aviso = el('p', { className: 'aviso', role: 'status' });
const versionNueva = el('p', { className: 'aviso', role: 'status' });
const contenido = el('div');
const nav = el('nav');
const arriba = el('div', { className: 'arriba' });
document.body.append(el('main', {}, arriba, versionNueva, aviso, contenido), nav);

const sinPestanas = (pantalla: Pantalla): boolean => ['ejercicios', 'texto', 'oir'].includes(pantalla);

class SinDiccionario extends Error {}

function alFallar(e: unknown): void {
  if (e instanceof SinDiccionario) {
    aviso.textContent = t('error.diccionario');
    return;
  }
  aviso.textContent = t(e instanceof NoGuardado ? 'error.guardar' : 'error.otro', { detalle: detalleDe(e) });
}

async function arrancar(): Promise<void> {
  const almacen = await abrirAlmacen(undefined, () => { aviso.textContent = t('error.otra-ventana'); });
  const diccionario = crearDiccionario(datos);
  let grande: Promise<Grande> | undefined;
  const detectar = crearDetector(datos, diccionario);
  const textos = crearTextos(datos);
  const sueltas = crearPreguntas(datos);
  const mias = crearMias(textos);
  const preguntas = { ...sueltas, flojas: crearFlojas(sueltas, textos, mias) };
  const textoDe = ({ material }: Tanda): Texto | undefined => textos.find((x) => x.id === material);
  const nombre = crearNombres(datos, [...preguntas.normas, ...mias]);
  const nota = crearNota(almacen);
  arriba.append(nota.aviso);
  let actual: Pantalla | undefined;
  /** Lo que se pide a mano, una palabra o una página de gramática. */
  const practicarSolo = (id: string): void => { ir({ pantalla: 'ejercicios', modo: 'flojas', que: 'flojas', de: [id] }); };
  const fichas = crearFichas(diccionario, datos.gramatica, almacen, alFallar, (id) => (actual === 'ejercicios' || actual === 'texto' ? undefined : () => { practicarSolo(id); }));
  let turno = 0;
  /** Lo último que se eligió, mientras la app siga abierta. */
  let eleccion: Eleccion = { modo: 'escribir', puntos: [], niveles: [] };

  async function pintar(sitio: Sitio): Promise<void> {
    const { pantalla, modo = 'escribir', tipo = 'texto', texto, fase } = sitio;
    const { palabras } = datos;
    const vistas: Record<Pantalla, () => HTMLElement | Promise<HTMLElement>> = {
      inicio: () => pantallaInicio({
        palabras, almacen, nota: nota.icono, lecturas: textos,
        leer: (cual) => { ir({ pantalla: 'texto', texto: cual, fase: LEER }); },
        flojasDe: (estados) => cuantasHay(preguntas.flojas, { puntos: [], niveles: FLOJAS }, { estados }, new Date().toISOString()),
        queHay: (tanda) => {
          const suyo = textoDe(tanda);
          const cual = modoDe(tanda);
          return suyo ? pasosDe(suyo, tanda.fase) : cual ? preguntas[cual] : [];
        },
        retomarla: (tanda) => {
          const [suyo, cual] = [textoDe(tanda), modoDe(tanda)];
          if (suyo) ir({ pantalla: 'texto', texto: suyo, fase: tanda.fase });
          else if (cual) ir({ pantalla: 'ejercicios', modo: cual, que: tanda });
        },
        textos: (cuales) => { ir({ pantalla: 'textos', tipo: cuales }); },
        practicar: (cual, que) => { ir({ pantalla: 'ejercicios', modo: cual, que }); },
        normas: () => { ir({ pantalla: 'normas' }); },
        expresiones: () => { ir({ pantalla: 'libro', por: 'expresiones' }); },
        escuchar: () => { ir({ pantalla: 'oir' }); },
        elegir: () => { ir({ pantalla: 'elegir' }); },
        libro: (color) => { ir({ pantalla: 'libro', ...(color ? { color } : { buscando: true }) }); },
        ajustes: () => { ir({ pantalla: 'ajustes' }); },
      }),
      libro: () => pantallaLibro({
        contenido: datos, mias: mias.filter((p) => !p.hueco).map((p) => p.palabra), diccionario, fichas, almacen, nota: nota.icono, alFallar, color: sitio.color, buscando: sitio.buscando ?? false, por: sitio.por,
        // Si no carga, al volver a buscar se intenta otra vez.
        grande: () => (grande ??= import('../generado/diccionario.json').then((d) => crearGrande(d.default)).catch((e: unknown) => {
          grande = undefined;
          throw new SinDiccionario('', { cause: e });
        })),
        practicarPagina: practicarSolo,
        practicarBloques: () => {
          almacen.progreso().then((p) => { ir({ pantalla: 'ejercicios', modo: 'flojas', que: 'flojas', de: bloquesQueTocan(datos.palabras, p, new Date().toISOString()) }); }).catch(alFallar);
        },
        practicarFrases: (dichas) => { ir({ pantalla: 'oir', dichas }); },
        practicar: (punto) => {
          eleccion = { ...eleccion, puntos: [punto] };
          ir({ pantalla: 'elegir' });
        },
      }),
      normas: () => pantallaNormas(preguntas.normas, nota.icono, (grupo) => { ir({ pantalla: 'ejercicios', modo: 'normas', grupo }); }),
      elegir: () => pantallaElegir(preguntas, eleccion, almacen, nota.icono, (nueva) => {
        eleccion = nueva;
        ir({ pantalla: 'ejercicios', modo: nueva.modo, filtro: nueva });
      }),
      textos: () => pantallaTextos({
        tipo, textos, almacen, nota: nota.icono, alFallar, abrir: (cual, comoLeer) => { ir({ pantalla: 'texto', texto: cual, fase: comoLeer }); },
      }),
      texto: () => (texto ? pantallaTexto({
        texto, fase, preguntas: preguntas.escribir, parejas: datos.parejas, almacen, fichas, nota: nota.icono, delante: (id) => { nota.delante(id); }, alFallar,
        salir: () => { ir({ pantalla: 'inicio' }); }, lista: () => { ir({ pantalla: 'textos', tipo: texto.tipo }); },
        traducir: () => { pintar({ pantalla: 'texto', texto }).catch(alFallar); },
        repasar: (de) => { ir({ pantalla: 'ejercicios', modo: 'escribir', de }); },
      }) : el('section')),
      oir: async () => pantallaOir({
        oir: !sitio.dichas, todas: sitio.dichas ?? paraEscuchar(datos, new Set((await almacen.estados()).map((e) => e.id))),
        nota: nota.icono, alFallar, salir: () => { ir({ pantalla: 'inicio' }); },
      }),
      ejercicios: () => pantallaEjercicio({
        modo, preguntas: preguntas[modo], palabras, diccionario, detectar, almacen, fichas, nota: nota.icono, delante: (id) => { nota.delante(id); }, alFallar,
        que: sitio.que ?? 'seguir', grupo: sitio.grupo, de: sitio.de, filtro: sitio.filtro, parejas: datos.parejas,
        // Son otra tanda en la misma pantalla.
        flojas: () => { pintar({ pantalla: 'ejercicios', modo: 'flojas', que: 'flojas' }).catch(alFallar); },
        enFrases: (de) => { pintar({ pantalla: 'ejercicios', modo: 'frases', de }).catch(alFallar); }, salir: () => { ir({ pantalla: 'inicio' }); },
      }),
      ajustes: () => pantallaAjustes({ almacen, nota: nota.icono, alApuntar: (hacer) => { nota.alGuardar(hacer); }, nombre, buscarVersion, actualizar, alFallar }),
    };
    const antes = actual;
    actual = pantalla;
    // Lo que falló en la pantalla de antes ya no va con esta.
    aviso.textContent = '';
    turno += 1;
    const mio = turno;
    fichas.cerrar();
    callar();
    nota.ir(pantalla);
    // La versión nueva solo se ofrece en Inicio: un ejercicio no se interrumpe.
    versionNueva.hidden = pantalla !== 'inicio';
    nav.hidden = sinPestanas(pantalla);
    const vista = await Promise.resolve().then(vistas[pantalla]).catch((e: unknown) => {
      if (antes && mio === turno) volver(antes, pantalla);
      throw e;
    });
    // Mientras se preparaba se ha ido a otra.
    if (mio !== turno) return;
    contenido.replaceChildren(vista);
    scrollTo(0, 0);
    for (const b of nav.querySelectorAll('button')) b.ariaCurrent = b.dataset['pantalla'] === pantalla ? 'page' : null;
  }

  /** No se ha podido abrir una pantalla: sigue la de antes, con sus pestañas y su sitio al ir atrás. */
  function volver(antes: Pantalla, fallida: Pantalla): void {
    actual = antes;
    nota.ir(antes);
    versionNueva.hidden = antes !== 'inicio';
    nav.hidden = sinPestanas(antes);
    if (antes === 'inicio' && fallida !== antes) history.back();
    if (antes !== 'inicio' && fallida === 'inicio') history.pushState(null, '');
  }

  /** Solo hay una entrada por encima de Inicio, así que Atrás siempre vuelve a él. */
  function ir(sitio: Sitio): void {
    if (sitio.pantalla === actual) return;
    if (sitio.pantalla === 'inicio') history.back();
    else if (actual === 'inicio') history.pushState(null, '');
    pintar(sitio).catch(alFallar);
  }

  window.onpopstate = () => {
    // Con algo abierto encima, Atrás solo lo cierra.
    const encima = document.querySelector<HTMLDialogElement>('dialog[open]');
    if (encima && actual !== 'inicio') {
      encima.close();
      history.pushState(null, '');
    } else if (actual !== 'inicio') pintar({ pantalla: 'inicio' }).catch(alFallar);
  };

  for (const p of ['inicio', 'libro', 'ajustes'] as const) {
    const b = boton(t(`tab.${p}`), () => { ir({ pantalla: p }); });
    b.prepend(dibujar(p));
    b.dataset['pantalla'] = p;
    nav.append(b);
  }
  await pintar({ pantalla: 'inicio' });
  navigator.storage.persist().catch(alFallar);
}

alHaberVersion(() => {
  versionNueva.replaceChildren(boton(t('version.nueva'), () => { actualizar().catch(alFallar); }));
});

// Si no llega a la primera pantalla, al menos se pueden sacar los datos.
arrancar().catch((e: unknown) => {
  nav.remove();
  arriba.remove();
  contenido.replaceChildren(pantallaEmergencia(e));
});
