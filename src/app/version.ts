// La versión nueva: se ofrece, se busca y se pone cuando el usuario la acepta.
import { registerSW } from 'virtual:pwa-register';

export type Busqueda = 'nueva' | 'ultima' | 'fallo';

let ofrecer: (() => void) | undefined;
let espera = false;

const activar = registerSW({
  onNeedRefresh() {
    espera = true;
    ofrecer?.();
  },
  onNeedReload() {
    // Recarga solo la pestaña que la acepta. Las demás pueden tener algo a medias.
  },
});

export function alHaberVersion(hacer: () => void): void {
  ofrecer = hacer;
  if (espera) hacer();
}

export async function actualizar(): Promise<void> {
  const registro = await navigator.serviceWorker.getRegistration();
  // Si ya no espera ninguna es que se activó desde otra pestaña, y basta con volver a cargar.
  if (!registro?.waiting) {
    location.reload();
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => { location.reload(); }, { once: true });
  await activar();
}

/** Pregunta si hay una más nueva y, si la hay, espera a que esté entera en el móvil. */
export async function buscarVersion(): Promise<Busqueda> {
  const registro = await navigator.serviceWorker.getRegistration();
  if (!registro || !navigator.onLine) return 'fallo';
  try {
    await registro.update();
  } catch {
    // Hay red pero no contesta.
    return 'fallo';
  }
  const bajando = registro.installing;
  if (bajando) {
    await new Promise<void>((listo) => {
      const mirar = (): void => { if (bajando.state !== 'installing') listo(); };
      bajando.addEventListener('statechange', mirar);
      mirar();
    });
    if (bajando.state === 'redundant') return 'fallo';
  }
  return registro.waiting && registro.active ? 'nueva' : 'ultima';
}
