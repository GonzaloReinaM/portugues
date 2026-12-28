import { NORMA_A_LA_VISTA } from '../../core/ajustes';
import { GRUPO } from '../../core/normas';
import type { Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import type { Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import { el } from '../../ui/el';

/** Lo que se pregunta. La norma que se practica sola está a la vista al principio de la tanda y luego se oculta. */
export function enunciado({ palabra, hueco, deNorma }: Pregunta, { material = '', posicion }: Tanda): Node[] {
  if (hueco) return [el('p', { textContent: traduccion(palabra) }), el('h1', { lang: 'pt-BR', textContent: hueco.join(t('ejercicio.hueco')) })];
  const h1 = el('h1', { textContent: traduccion(palabra), lang: deNorma?.como === 'espanol' ? 'pt-BR' : 'es' });
  if (!deNorma) return [h1, el('p', { textContent: palabra.pista })];
  const mezclada = material === GRUPO.mezcladas || material === GRUPO.todo;
  if (mezclada || posicion >= NORMA_A_LA_VISTA) return [h1];
  return [el('p', { textContent: deNorma.irregular ? t('normas.no-sigue', { regla: deNorma.norma.regla }) : deNorma.norma.regla }), h1];
}
