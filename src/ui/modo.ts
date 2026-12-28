// Claro, oscuro o como el móvil. Los colores de cada uno están en estilos.css.
export const MODOS = ['claro', 'oscuro', 'movil'] as const;
export type Modo = (typeof MODOS)[number];

export const leerModo = (valor: string | undefined): Modo => MODOS.find((m) => m === valor) ?? 'movil';

/** La barra del móvil toma el color del fondo. */
function pintarBarra(): void {
  const fondo = getComputedStyle(document.documentElement).backgroundColor;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', fondo);
}

export function aplicarModo(modo: Modo): void {
  if (modo === 'movil') delete document.documentElement.dataset['tema'];
  else document.documentElement.dataset['tema'] = modo;
  pintarBarra();
  try {
    // Lo lee public/modo.js al abrir, antes de que se pueda leer la base.
    localStorage.setItem('tema', modo);
  } catch {
    // Sin este recuerdo solo se nota al abrir. La elección está en la base.
  }
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintarBarra);
