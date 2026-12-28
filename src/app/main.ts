import { registerSW } from 'virtual:pwa-register';
import { pantallaAjustes } from '../features/ajustes/ajustes';
import { pantallaEjercicio } from '../features/ejercicios/ejercicio';
import { pantallaNormas } from '../features/ejercicios/normas';
import { pantallaInicio } from '../features/inicio/inicio';
import { pantallaLibro } from '../features/libro/libro';
import { crearDetector } from '../core/detectar';
import type { Color, Que } from '../core/elegir';
import { crearDiccionario } from '../core/diccionario';
import { crearPreguntas, type Modo } from '../core/preguntas';
import { detalleDe } from '../core/texto';
import generado from '../generado/contenido.json';
import type { Contenido, Tanda } from '../core/tipos';
import { t } from '../i18n/t';
import { abrirAlmacen, NoGuardado } from '../storage/db';
import '../ui/estilos.css';
import { boton, el } from '../ui/el';
import { crearFichas } from '../ui/ficha';
import { pantallaEmergencia } from './emergencia';
import { crearNota } from './nota';

// El JSON lo escribe scripts/contenido.mjs, que ya lo ha comprobado.
const datos = generado as Contenido;

type Pantalla = 'inicio' | 'libro' | 'normas' | 'ejercicios' | 'ajustes';

/** Una pantalla con lo que se le pide. */
interface Sitio {
  pantalla: Pantalla;
  color?: Color;
  buscando?: boolean;
  modo?: Modo;
  que?: Que | Tanda;
  grupo?: string;
  /** Palabras recién memorizadas, para verlas en frases. */
  de?: string[];
}

const aviso = el('p', { className: 'aviso', role: 'status' });
const versionNueva = el('p', { className: 'aviso', role: 'status' });
const contenido = el('div');
const nav = el('nav');
const arriba = el('div', { className: 'arriba' });
document.body.append(el('main', {}, arriba, versionNueva, aviso, contenido), nav);

function alFallar(e: unknown): void {
  aviso.textContent = t(e instanceof NoGuardado ? 'error.guardar' : 'error.otro', { detalle: detalleDe(e) });
}

async function arrancar(): Promise<void> {
  const almacen = await abrirAlmacen();
  const diccionario = crearDiccionario(datos);
  const detectar = crearDetector(datos, diccionario);
  const preguntas = crearPreguntas(datos);
  const fichas = crearFichas(diccionario, almacen, alFallar);
  const nota = crearNota(almacen);
  arriba.append(nota.aviso);
  let actual: Pantalla | undefined;
  let turno = 0;

  async function pintar(sitio: Sitio): Promise<void> {
    const { pantalla, modo = 'escribir' } = sitio;
    const { palabras } = datos;
    const vistas: Record<Pantalla, () => HTMLElement | Promise<HTMLElement>> = {
      inicio: () => pantallaInicio({
        palabras, preguntas, almacen, nota: nota.icono,
        practicar: (cual, que) => { ir({ pantalla: 'ejercicios', modo: cual, que }); },
        normas: () => { ir({ pantalla: 'normas' }); },
        libro: (color) => { ir({ pantalla: 'libro', ...(color ? { color } : { buscando: true }) }); },
        ajustes: () => { ir({ pantalla: 'ajustes' }); },
      }),
      libro: () => pantallaLibro({
        contenido: datos, diccionario, fichas, almacen, nota: nota.icono, alFallar, color: sitio.color, buscando: sitio.buscando ?? false,
      }),
      normas: () => pantallaNormas(preguntas.normas, nota.icono, (grupo) => { ir({ pantalla: 'ejercicios', modo: 'normas', grupo }); }),
      ejercicios: () => pantallaEjercicio({
        modo, preguntas: preguntas[modo], palabras, diccionario, detectar, almacen, fichas, nota: nota.icono, delante: (id) => { nota.delante(id); }, alFallar,
        que: sitio.que ?? 'seguir', grupo: sitio.grupo, de: sitio.de, parejas: datos.parejas,
        // Es otra tanda en la misma pantalla.
        enFrases: (de) => { pintar({ pantalla: 'ejercicios', modo: 'frases', de }).catch(alFallar); }, salir: () => { ir({ pantalla: 'inicio' }); },
      }),
      ajustes: () => pantallaAjustes(almacen, nota.icono, alFallar),
    };
    actual = pantalla;
    turno += 1;
    const mio = turno;
    fichas.cerrar();
    nota.ir(pantalla);
    // La versión nueva solo se ofrece en Inicio: un ejercicio no se interrumpe.
    versionNueva.hidden = pantalla !== 'inicio';
    nav.hidden = pantalla === 'ejercicios';
    const vista = await vistas[pantalla]();
    // Mientras se preparaba se ha ido a otra.
    if (mio !== turno) return;
    contenido.replaceChildren(vista);
    scrollTo(0, 0);
    for (const b of nav.querySelectorAll('button')) b.ariaCurrent = b.dataset['pantalla'] === pantalla ? 'page' : null;
  }

  /** Solo hay una entrada por encima de Inicio, así que Atrás siempre vuelve a él. */
  function ir(sitio: Sitio): void {
    if (sitio.pantalla === actual) return;
    if (sitio.pantalla === 'inicio') history.back();
    else if (actual === 'inicio') history.pushState(null, '');
    actual = sitio.pantalla;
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
    b.dataset['pantalla'] = p;
    nav.append(b);
  }
  await pintar({ pantalla: 'inicio' });
  navigator.storage.persist().catch(alFallar);
}

// La versión nueva espera a que la aceptes. Aceptarla en una pestaña no recarga las demás, que pueden tener algo a medias.
let aceptada = false;
const activar = registerSW({
  onNeedRefresh() {
    versionNueva.replaceChildren(boton(t('version.nueva'), () => { actualizar().catch(alFallar); }));
  },
  onNeedReload() {
    if (aceptada) location.reload();
  },
});

async function actualizar(): Promise<void> {
  aceptada = true;
  const registro = await navigator.serviceWorker.getRegistration();
  // Si ya no espera ninguna es que se activó desde otra pestaña, y basta con volver a cargar.
  if (registro?.waiting) await activar();
  else location.reload();
}

// Si no llega a la primera pantalla, al menos se pueden sacar los datos.
arrancar().catch((e: unknown) => {
  nav.remove();
  arriba.remove();
  contenido.replaceChildren(pantallaEmergencia(e));
});
