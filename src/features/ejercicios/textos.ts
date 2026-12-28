import { aMedias, LEER, listar, type Texto } from '../../core/textos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

interface Entorno {
  tipo: Texto['tipo'];
  textos: readonly Texto[];
  almacen: Almacen;
  nota: HTMLElement;
  abrir: (texto: Texto, fase?: string) => void;
  alFallar: (e: unknown) => void;
}

/** Los textos o los chats, con los que más palabras flojas llevan delante. */
export async function pantallaTextos({ tipo, textos, almacen, nota, abrir, alFallar }: Entorno): Promise<HTMLElement> {
  const [tandas, estados, guardado] = await Promise.all([almacen.tandas(), almacen.estados(), almacen.ajuste('ocultar-hechos')]);
  const todos = listar(textos.filter((x) => x.tipo === tipo), tandas, estados, new Date().toISOString());
  const lista = el('div');
  let ocultar = guardado === 'si';

  const entrar = (texto: Texto, nombre: string, fase?: string): HTMLButtonElement => {
    const a = aMedias(tandas, texto.id, fase);
    return boton(a ? t('textos.a-medias', { que: nombre, n: a.cola.length - a.posicion }) : nombre, () => { abrir(texto, fase); });
  };
  function pintar(): void {
    const van = todos.filter((x) => !(ocultar && x.hecho));
    lista.replaceChildren(
      ...van.map(({ texto, nuevas, flojas, hecho }) => el('div', { className: 'caja' },
        el('p', { className: 'fuerte', textContent: texto.titulo }),
        el('p', { className: 'gris', textContent: [
          t('libro.punto', { n: texto.punto }), t('textos.nuevas', { n: nuevas }), t('textos.flojas', { n: flojas }), ...(hecho ? [t('textos.hecho')] : []),
        ].join(' · ') }),
        el('div', { className: 'arreglos' },
          ...(tipo === 'chat' ? [entrar(texto, t('textos.empezar'))] : [entrar(texto, t('textos.escribir')), entrar(texto, t('textos.leer'), LEER)])))),
      ...(van.length ? [] : [el('p', { textContent: t('libro.vacio') })]),
      ...(van.length > 1 ? [boton(t('textos.azar'), () => {
        const uno = van[Math.floor(Math.random() * van.length)];
        if (uno) abrir(uno.texto);
      }, 'uno')] : []),
      ...(todos.some((x) => x.hecho) ? [boton(t(ocultar ? 'textos.ver' : 'textos.ocultar'), () => {
        almacen.guardarAjuste('ocultar-hechos', ocultar ? 'no' : 'si').then(() => { ocultar = !ocultar; pintar(); }).catch(alFallar);
      }, 'linea')] : []));
  }
  pintar();
  return el('section', {},
    el('header', { className: 'cabecera' }, el('div', { className: 'entre' }, el('h1', { textContent: t(tipo === 'chat' ? 'modo.chats' : 'modo.textos') }), nota)),
    lista);
}
