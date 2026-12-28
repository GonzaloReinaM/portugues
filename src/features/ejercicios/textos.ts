import { aMedias, LEER, listar, type EnLista, type Texto } from '../../core/textos';
import { leido } from '../../core/texto';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { fila } from '../../ui/fila';
import { resumen } from '../../ui/material';

interface Entorno {
  tipo: Texto['tipo'];
  textos: readonly Texto[];
  almacen: Almacen;
  nota: HTMLElement;
  abrir: (texto: Texto, fase?: string) => void;
  alFallar: (e: unknown) => void;
}

/** Los textos o los chats, de fácil a difícil. Se eligen por nivel y por tema. */
export async function pantallaTextos({ tipo, textos, almacen, nota, abrir, alFallar }: Entorno): Promise<HTMLElement> {
  const [tandas, estados, guardado, antes] = await Promise.all([almacen.tandas(), almacen.estados(), almacen.ajuste('ocultar-hechos'), almacen.ajuste('textos')]);
  /** Lo que se eligió la última vez. */
  const elegido: { nivel?: Texto['nivel'] | undefined; tema: string } = { tema: '', ...leido(antes) };
  const elegir = (cambio: Partial<typeof elegido>): void => {
    Object.assign(elegido, cambio);
    almacen.guardarAjuste('textos', JSON.stringify(elegido)).catch(alFallar);
    pintar();
  };
  const todos = listar(textos.filter((x) => x.tipo === tipo), tandas, estados, new Date().toISOString());
  const niveles = [...new Set(todos.map((x) => x.texto.nivel))];
  const temas = [...new Set(todos.map((x) => x.texto.tema))].sort((a, b) => a.localeCompare(b, 'es'));
  const cuerpo = el('div');
  let ocultar = guardado === 'si';

  const conLoQueQueda = (texto: Texto, nombre: string, fase?: string): string => {
    const a = aMedias(tandas, texto.id, fase);
    return a ? t('textos.a-medias', { que: nombre, n: a.cola.length - a.posicion }) : nombre;
  };
  const una = (x: EnLista): HTMLElement => (tipo === 'chat'
    ? fila(x.texto.titulo, conLoQueQueda(x.texto, resumen(x)), () => { abrir(x.texto); })
    : fila(x.texto.titulo, resumen(x), () => { abrir(x.texto, LEER); },
      boton(conLoQueQueda(x.texto, t('textos.escribir')), () => { abrir(x.texto); }, 'linea')));

  function porNivel(): HTMLElement {
    return el('div', { className: 'vistas', role: 'group', ariaLabel: t('textos.nivel') }, ...[undefined, ...niveles].map((n) => {
      const b = boton(n ? t(`nivel.${n}`) : t('textos.niveles'), () => { elegir({ nivel: n }); });
      b.ariaPressed = String(n === elegido.nivel);
      return b;
    }));
  }
  function porTema(): HTMLElement {
    const cual = el('select', { ariaLabel: t('textos.tema'), onchange: () => { elegir({ tema: cual.value }); } },
      ...['', ...temas].map((x) => el('option', { value: x, textContent: x || t('textos.temas') })));
    cual.value = elegido.tema;
    return cual;
  }

  function pintar(): void {
    if (!temas.includes(elegido.tema)) elegido.tema = '';
    if (elegido.nivel && !niveles.includes(elegido.nivel)) elegido.nivel = undefined;
    const { nivel, tema } = elegido;
    const van = todos.filter(({ texto, hecho }) => !(ocultar && hecho) && (!nivel || texto.nivel === nivel) && (!tema || texto.tema === tema));
    cuerpo.replaceChildren(
      ...(niveles.length > 1 ? [porNivel()] : []),
      ...(temas.length > 1 ? [porTema()] : []),
      el('ul', {}, ...van.map(una)),
      ...(van.length ? [] : [el('p', { className: 'gris', textContent: t('libro.vacio') })]),
      ...(todos.some((x) => x.hecho) ? [boton(t(ocultar ? 'textos.ver' : 'textos.ocultar'), () => {
        almacen.guardarAjuste('ocultar-hechos', ocultar ? 'no' : 'si').then(() => { ocultar = !ocultar; pintar(); }).catch(alFallar);
      }, 'linea')] : []));
  }
  pintar();
  return el('section', {},
    el('header', { className: 'cabecera' }, el('div', { className: 'entre' }, el('h1', { textContent: t(tipo === 'chat' ? 'modo.chats' : 'modo.textos') }), nota)),
    cuerpo);
}
