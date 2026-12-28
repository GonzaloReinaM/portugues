import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { el } from '../../ui/el';

export async function pantallaEstado(almacen: Almacen): Promise<HTMLElement> {
  const { respuestas } = await almacen.todo();
  return el('section', {},
    el('h1', { textContent: t('tab.estado') }),
    el('p', { textContent: t('estado.respuestas', { n: respuestas.length }) }),
  );
}
