import { largo, type EnLista } from '../core/textos';
import { t } from '../i18n/t';

/** Lo que se dice de un texto o un chat debajo de su título. */
export const resumen = ({ texto, hecho }: EnLista): string => [
  t(`nivel.${texto.nivel}`), texto.tema, t('textos.palabras', { n: largo(texto) }), ...(hecho ? [t('textos.hecho')] : []),
].join(' · ');
