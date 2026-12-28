import { elegirVoz } from '../core/voz';
import { detalleDe } from '../core/texto';
import { t } from '../i18n/t';
import { el } from './el';
import { botonIcono } from './icono';

const puede = 'speechSynthesis' in window;
// Pedirlas ya hace que el móvil las tenga listas al tocar: la primera vez las da vacías.
if (puede) speechSynthesis.getVoices();

/** Lo que está sonando. */
let suena: symbol | undefined;

/** Al cambiar de pantalla no sigue sonando lo de antes. */
export function callar(): void {
  if (suena) speechSynthesis.cancel();
  suena = undefined;
}

/** Lee un texto con la voz del móvil, o varios seguidos. Si no puede, lo dice al lado. Con `yaMismo` suena sin tocarlo. */
export function altavoz(texto: string | readonly string[], { nombre, yaMismo = false }: { nombre?: string; yaMismo?: boolean } = {}): HTMLElement {
  const aviso = el('span', { className: 'gris', role: 'status' });
  const fallo = (detalle: string): void => { aviso.textContent = t('voz.fallo', { detalle }); };
  const yo = Symbol('altavoz');
  const varios = typeof texto !== 'string';
  const frases = varios ? texto : [texto];

  function decir(): void {
    aviso.textContent = '';
    // Una lectura larga se para tocando otra vez.
    if (varios && suena === yo) {
      callar();
      return;
    }
    const voces = puede ? speechSynthesis.getVoices() : [];
    const voz = elegirVoz(voces);
    if (!puede || (voces.length && !voz)) {
      aviso.textContent = t('voz.sin');
      return;
    }
    try {
      speechSynthesis.cancel();
      suena = yo;
      frases.forEach((una, i) => {
        const frase = new SpeechSynthesisUtterance(una);
        frase.lang = voz?.lang ?? 'pt-BR';
        frase.voice = voz ?? null;
        // Tocar otra vez corta la anterior, y eso no es un fallo.
        frase.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') fallo(e.error); };
        if (i === frases.length - 1) frase.onend = () => { if (suena === yo) suena = undefined; };
        speechSynthesis.speak(frase);
      });
    } catch (e) {
      fallo(detalleDe(e));
    }
  }

  const b = botonIcono('altavoz', nombre ?? t('voz.escuchar', { texto: frases.join(' ') }), decir);
  // En un acierto el campo sigue activo, y así el teclado no se cierra.
  b.onmousedown = (e) => { e.preventDefault(); };
  if (yaMismo) queueMicrotask(decir);
  return el('span', { className: 'altavoz' }, b, aviso);
}
