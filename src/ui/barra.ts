// Una barra partida en trozos, cada uno del ancho que le toca. Va en SVG, donde el ancho es un dato y no un estilo.
const SVG = 'http://www.w3.org/2000/svg';

/** Los números van aparte en la pantalla, así que esto no se lee en voz alta. */
export function barra(partes: readonly { clase: string; cuantas: number }[]): SVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'barra');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('viewBox', `0 0 ${String(partes.reduce((n, p) => n + p.cuantas, 0) || 1)} 1`);
  let x = 0;
  for (const { clase, cuantas } of partes) {
    const trozo = document.createElementNS(SVG, 'rect');
    for (const [nombre, valor] of Object.entries({ class: clase, x, width: cuantas, height: 1 })) trozo.setAttribute(nombre, String(valor));
    svg.append(trozo);
    x += cuantas;
  }
  return svg;
}
