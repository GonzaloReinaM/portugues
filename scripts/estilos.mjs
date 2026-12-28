// Para la comprobación si una hoja de estilos lleva un color o un texto suelto.
import { globSync, readFileSync } from 'node:fs';
import { sueltos } from './colores.mjs';

const errores = globSync('src/**/*.css').flatMap((f) => sueltos(readFileSync(f, 'utf8')).map((e) => `${f}, ${e}`));
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}
