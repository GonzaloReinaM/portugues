import { registerSW } from 'virtual:pwa-register';
import { pantallaAjustes } from '../features/ajustes/ajustes';
import { pantallaEscribir } from '../features/ejercicios/escribir';
import { pantallaEstado } from '../features/estado/estado';
import { pantallaLibro } from '../features/libro/libro';
import { crearDetector } from '../core/detectar';
import { crearDiccionario } from '../core/diccionario';
import { detalleDe } from '../core/texto';
import generado from '../generado/contenido.json';
import type { Contenido } from '../core/tipos';
import { t } from '../i18n/t';
import { abrirAlmacen, NoGuardado } from '../storage/db';
import '../ui/estilos.css';
import { boton, el } from '../ui/el';
import { crearFichas } from '../ui/ficha';
import { aplicarModo, leerModo } from '../ui/modo';
import { pantallaEmergencia } from './emergencia';
import { crearNota } from './nota';

// El JSON lo escribe scripts/contenido.mjs, que ya lo ha comprobado.
const datos = generado as Contenido;

const PANTALLAS = ['estado', 'libro', 'ejercicios', 'ajustes'] as const;
type Pantalla = (typeof PANTALLAS)[number];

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
  aplicarModo(leerModo(await almacen.ajuste('tema')));
  const diccionario = crearDiccionario(datos);
  const detectar = crearDetector(datos, diccionario);
  const fichas = crearFichas(diccionario);
  const nota = crearNota(almacen);
  arriba.append(nota.aviso);

  async function ir(pantalla: Pantalla): Promise<void> {
    const vistas: Record<Pantalla, () => HTMLElement | Promise<HTMLElement>> = {
      estado: () => pantallaEstado(almacen),
      libro: () => pantallaLibro(datos, diccionario, fichas),
      ejercicios: () => pantallaEscribir({
        palabras: datos.palabras, diccionario, detectar, almacen, fichas, nota: nota.icono, delante: (id) => { nota.delante(id); }, alFallar,
        salir: () => { ir('estado').catch(alFallar); },
      }),
      ajustes: () => pantallaAjustes(almacen, alFallar),
    };
    fichas.cerrar();
    nota.ir(pantalla);
    // El ejercicio pone el icono en su cabecera y no se interrumpe con avisos.
    if (pantalla !== 'ejercicios') arriba.append(nota.icono);
    versionNueva.hidden = pantalla === 'ejercicios';
    contenido.replaceChildren(await vistas[pantalla]());
    for (const b of nav.querySelectorAll('button')) {
      b.ariaCurrent = b.dataset['pantalla'] === pantalla ? 'page' : null;
    }
  }

  for (const p of PANTALLAS) {
    const b = boton(t(`tab.${p}`), () => { ir(p).catch(alFallar); });
    b.dataset['pantalla'] = p;
    nav.append(b);
  }
  await ir('estado');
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
