import { elegirVoz } from '../core/voz';
import { detalleDe } from '../core/texto';
import { t } from '../i18n/t';
import { el } from './el';
import { botonIcono } from './icono';

const puede = 'speechSynthesis' in window;
// Pedirlas ya hace que el móvil las tenga listas al tocar: la primera vez las da vacías.
if (puede) speechSynthesis.getVoices();

/** Lee un texto con la voz del móvil. Si no puede, lo dice al lado. */
export function altavoz(texto: string): HTMLElement {
  const aviso = el('span', { className: 'gris', role: 'status' });
  const fallo = (detalle: string): void => { aviso.textContent = t('voz.fallo', { detalle }); };

  function decir(): void {
    aviso.textContent = '';
    const voces = puede ? speechSynthesis.getVoices() : [];
    const voz = elegirVoz(voces);
    if (!puede || (voces.length && !voz)) {
      aviso.textContent = t('voz.sin');
      return;
    }
    try {
      const frase = new SpeechSynthesisUtterance(texto);
      frase.lang = voz?.lang ?? 'pt-BR';
      frase.voice = voz ?? null;
      // Tocar otra vez corta la anterior, y eso no es un fallo.
      frase.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') fallo(e.error); };
      speechSynthesis.cancel();
      speechSynthesis.speak(frase);
    } catch (e) {
      fallo(detalleDe(e));
    }
  }

  const b = botonIcono('altavoz', t('voz.escuchar', { texto }), decir);
  // En un acierto el campo sigue activo, y así el teclado no se cierra.
  b.onmousedown = (e) => { e.preventDefault(); };
  return el('span', { className: 'altavoz' }, b, aviso);
}
