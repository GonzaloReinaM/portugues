// Sirve una carpeta u otra en la misma dirección, como cuando se publica una versión nueva.
import { appendFile, cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const TIPOS: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

export async function servir(primera: string) {
  let carpeta = primera;
  const servidor = createServer((peticion, respuesta) => {
    const ruta = normalize(new URL(peticion.url ?? '/', 'http://x').pathname).replace(/^\/portugues\//, '');
    const fichero = join(carpeta, ruta || 'index.html');
    readFile(fichero).then((datos) => {
      respuesta.writeHead(200, { 'content-type': TIPOS[extname(fichero)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(datos);
    }).catch(() => { respuesta.writeHead(404).end(); });
  });
  await new Promise<void>((listo) => { servidor.listen(0, 'localhost', listo); });
  return {
    url: `http://localhost:${String((servidor.address() as AddressInfo).port)}/portugues/`,
    publicar(otra: string): void { carpeta = otra; },
    async cerrar(): Promise<void> {
      servidor.closeAllConnections();
      await new Promise((listo) => { servidor.close(listo); });
    },
  };
}

/** La de ahora y, al publicarla, otra igual que el navegador toma por nueva. */
export async function servirDosVersiones() {
  const otra = await mkdtemp(join(tmpdir(), 'version-'));
  await cp('dist', otra, { recursive: true });
  await appendFile(join(otra, 'sw.js'), '\n// otra versión');
  const servidor = await servir('dist');
  return {
    url: servidor.url,
    publicarOtra(): void { servidor.publicar(otra); },
    async cerrar(): Promise<void> {
      await servidor.cerrar();
      await rm(otra, { recursive: true });
    },
  };
}
