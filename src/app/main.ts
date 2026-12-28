import { registerSW } from 'virtual:pwa-register';
import { pantallaAjustes } from '../features/ajustes/ajustes';
import { pantallaEscribir } from '../features/ejercicios/escribir';
import { pantallaEstado } from '../features/estado/estado';
import { pantallaLibro } from '../features/libro/libro';
import { crearDiccionario } from '../core/diccionario';
import generado from '../generado/contenido.json';
import type { Contenido } from '../core/tipos';
import { t } from '../i18n/t';
import { abrirAlmacen, NoGuardado } from '../storage/db';
import '../ui/estilos.css';
import { boton, el } from '../ui/el';
import { crearFichas } from '../ui/ficha';
import { aplicarModo, leerModo } from '../ui/modo';
import { detalleDe, pantallaEmergencia } from './emergencia';
import { crearNota } from './nota';

// El JSON lo escribe scripts/contenido.mjs, que ya lo ha comprobado.
const datos = generado as Contenido;

const PANTALLAS = ['estado', 'libro', 'ejercicios', 'ajustes'] as const;
type Pantalla = (typeof PANTALLAS)[number];

const aviso = el('p', { className: 'aviso', role: 'status' });
const contenido = el('div');
const nav = el('nav');
const arriba = el('div', { className: 'arriba' });
document.body.append(el('main', {}, arriba, aviso, contenido), nav);

function alFallar(e: unknown): void {
  aviso.textContent = t(e instanceof NoGuardado ? 'error.guardar' : 'error.otro', { detalle: detalleDe(e) });
}

async function arrancar(): Promise<void> {
  const almacen = await abrirAlmacen();
  aplicarModo(leerModo(await almacen.ajuste('tema')));
  const diccionario = crearDiccionario(datos);
  const fichas = crearFichas(diccionario);
  const nota = crearNota(almacen);
  arriba.append(nota.aviso, nota.icono);

  async function ir(pantalla: Pantalla): Promise<void> {
    const vistas: Record<Pantalla, () => HTMLElement | Promise<HTMLElement>> = {
      estado: () => pantallaEstado(almacen),
      libro: () => pantallaLibro(datos, diccionario, fichas),
      ejercicios: () => pantallaEscribir(datos.palabras, almacen, fichas, alFallar),
      ajustes: () => pantallaAjustes(almacen, alFallar),
    };
    fichas.cerrar();
    nota.ir(pantalla);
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

// La versión nueva espera a que la aceptes.
const actualizar = registerSW({
  onNeedRefresh() {
    aviso.replaceChildren(boton(t('version.nueva'), () => { void actualizar(true); }));
  },
});

// Si no llega a la primera pantalla, al menos se pueden sacar los datos.
arrancar().catch((e: unknown) => {
  nav.remove();
  arriba.remove();
  contenido.replaceChildren(pantallaEmergencia(e));
});
