// Prueba provisional del altavoz (paso 12). Se quita cuando el de verdad esté en las palabras.
import { elegirVoz } from '../../core/voz';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';

const ESPERA = 5_000;

export function pruebaDeVoz(): HTMLElement {
  const aviso = el('p', { className: 'gris', role: 'status' });
  const puede = 'speechSynthesis' in window;
  // Pedirlas ya hace que el móvil las tenga listas al tocar: la primera vez las da vacías.
  if (puede) speechSynthesis.getVoices();

  function probar(): void {
    const voces = puede ? speechSynthesis.getVoices() : [];
    const voz = elegirVoz(voces);
    if (!puede || (voces.length && !voz)) {
      aviso.textContent = t('voz.sin');
      return;
    }
    const frase = new SpeechSynthesisUtterance(t('voz.frase'));
    frase.lang = voz?.lang ?? 'pt-BR';
    frase.voice = voz ?? null;
    const cual = voz
      ? t('voz.cual', { nombre: voz.name, idioma: voz.lang, red: t(voz.localService ? 'voz.red.no' : 'voz.red.si') })
      : t('voz.desconocida');
    const fallo = (detalle: string) => { aviso.textContent = `${t('voz.fallo', { detalle })} ${cual}`; };
    const espera = setTimeout(() => { fallo(''); }, ESPERA);
    frase.onstart = () => { clearTimeout(espera); aviso.textContent = `${t('voz.suena')} ${cual}`; };
    frase.onerror = (e) => {
      clearTimeout(espera);
      // Tocar otra vez corta la anterior, y eso no es un fallo.
      if (e.error !== 'canceled' && e.error !== 'interrupted') fallo(e.error);
    };
    aviso.textContent = t('voz.probando');
    speechSynthesis.cancel();
    speechSynthesis.speak(frase);
  }

  return el('div', {}, boton(t('voz.probar'), probar), aviso);
}
