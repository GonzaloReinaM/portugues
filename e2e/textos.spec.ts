import { expect, type Page } from '@playwright/test';
import { crearTextos, pasosDe, type Texto } from '../src/core/textos';
import type { Contenido, Estado } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { bajarCopia, boton, campo, conProgreso, pocoContraste, responder, test } from './comun';

const curso = generado as Contenido;
const textos = crearTextos(curso);
const uno = (tipo: Texto['tipo']): Texto => {
  const x = textos.find((y) => y.tipo === tipo);
  if (!x) throw new Error(`falta un ${tipo}`);
  return x;
};
const idDe = (pt: string): string => curso.palabras.find((p) => p.pt === pt)?.id ?? '';
const enCaja = (page: Page, texto: Texto) => page.locator('.fila').filter({ hasText: texto.titulo });
const estrellasDe = (copia: string): Map<string, number> => new Map(copia.split('\n').filter((l) => l.includes('"estrellas"'))
  .map((l) => JSON.parse(l) as Estado).map((e) => [e.id, e.estrellas]));

/** El chat, ya en un mensaje. */
async function abrirElChat(page: Page, posicion: number): Promise<void> {
  const texto = uno('chat');
  await conProgreso(page, [], {
    tandas: [{ id: 't', ejercicio: 'chats', material: texto.id, cola: pasosDe(texto).map((p) => p.id), posicion, aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
}

test('un texto al portugués se deja a medias, se hace otra cosa y se sigue en la misma frase', async ({ page }) => {
  const texto = uno('texto');
  const [primera, segunda] = texto.frases;
  await page.goto('./');
  await boton(page, 'Textos').click();
  await enCaja(page, texto).getByRole('button', { name: 'Traducir' }).click();
  await expect(page.locator('h1')).toHaveText(primera?.es ?? '');
  await responder(page, primera?.pt ?? '');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await boton(page, 'Siguiente').click();
  await expect(page.locator('h1')).toHaveText(segunda?.es ?? '');
  await boton(page, 'Salir').click();
  // Desde Inicio se sigue, y otra tanda no lo pierde.
  await expect(page.getByRole('button', { name: /Seguir donde ibas/ })).toContainText('Quedan 6');
  await boton(page, 'Seguir practicando').click();
  await boton(page, 'Salir').click();
  await boton(page, 'Textos').click();
  await enCaja(page, texto).getByRole('button', { name: 'Traducir, quedan 6' }).click();
  await expect(page.locator('h1')).toHaveText(segunda?.es ?? '');
  await boton(page, 'Salir').click();
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  await expect(page.locator('h1')).toHaveText(segunda?.es ?? '');
});

test('leer un texto: lo que no se marca sigue sin ver, y lo marcado sale para repasar', async ({ page }) => {
  const texto = uno('texto');
  await page.goto('./');
  await boton(page, 'Textos').click();
  await enCaja(page, texto).locator('.abre').click();
  await expect(page.getByText('Mi abuela está feliz.')).toBeHidden();
  const palabra = (nombre: string) => page.locator('.leyendo').getByRole('button', { name: nombre, exact: true });
  await palabra('feliz').click();
  await boton(page, 'No la sabía').click();
  await expect(page.locator('.leyendo .marcada')).toHaveText(['feliz']);
  expect(await pocoContraste(page)).toEqual([]);
  await palabra('avó').first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  // La que solo se tocó tampoco se da por sabida si se cierra la app en medio.
  await page.reload();
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  // Está entero, y cada párrafo enseña y esconde su traducción.
  await expect(page.locator('.leyendo')).toHaveText(texto.frases.map((f) => f.pt));
  const primera = boton(page, 'Traducción').first();
  await primera.click();
  await expect(page.locator('.parrafo > .gris:visible')).toHaveText([texto.frases[0]?.es ?? '']);
  await primera.click();
  await expect(page.locator('.parrafo > .gris:visible')).toHaveCount(0);
  await boton(page, 'Terminar').click();
  // Al final, lo marcado y traducirlo.
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
  await expect(boton(page, 'Traducir este texto')).toBeVisible();
  await expect(page.locator('.fila')).toHaveCount(1);
  await expect(page.locator('.fila')).toContainText('feliz');
  await boton(page, 'Repasar estas').click();
  await expect(page.getByText('Queda 1')).toBeVisible();
  await expect(page.locator('section h1')).toHaveText('feliz');
  await boton(page, 'Salir').click();
  await boton(page, 'Textos').click();
  await expect(enCaja(page, texto)).toContainText('Hecho');
  await boton(page, 'Ocultar los hechos').click();
  await expect(enCaja(page, texto)).toHaveCount(0);
  await page.reload();
  await boton(page, 'Textos').click();
  await expect(boton(page, 'Ver también los hechos')).toBeVisible();
  await expect(enCaja(page, texto)).toHaveCount(0);
  const copia = await bajarCopia(page);
  // Repasar es solo práctica.
  expect(copia.split('\n').find((l) => l.includes('"ejercicio":"escribir"') && l.includes('"cola"'))).toContain('"fase":"repaso"');
  const estrellas = estrellasDe(copia);
  // *Avó* se tocó y vuelve a salir más adelante.
  expect([estrellas.get(idDe('feliz')), estrellas.get(idDe('festa')), estrellas.get(idDe('avó'))]).toEqual([0, undefined, undefined]);
});

test('desde Inicio se lee el que toca, y al acabar se traduce ese mismo', async ({ page }) => {
  const texto = uno('texto');
  await page.goto('./');
  await page.getByRole('button', { name: /^Para leer/ }).click();
  await expect(page.locator('h1')).toHaveText(texto.titulo);
  await boton(page, 'Terminar').click();
  await boton(page, 'Traducir este texto').click();
  await expect(page.locator('h1')).toHaveText(texto.frases[0]?.es ?? '');
  await boton(page, 'Salir').click();
  // Ya está hecho, así que se propone otro.
  await expect(page.getByRole('button', { name: /^Para leer/ })).not.toContainText(texto.titulo);
});

test('un chat: contesto, marco lo que no sabía, salgo y sigo en el mismo mensaje', async ({ page }) => {
  const texto = uno('chat');
  const [uno1, dos] = pasosDe(texto);
  await page.goto('./');
  await boton(page, 'Chats').click();
  await enCaja(page, texto).locator('.abre').click();
  await expect(page.locator('h1')).toHaveText(uno1?.escribe?.es ?? '');
  await expect(page.locator('.globo')).toHaveCount(1);
  await responder(page, 'oi');
  // Marcar fallos es opcional.
  await boton(page, 'Siguiente').click();
  await expect(page.locator('h1')).toHaveText(dos?.escribe?.es ?? '');
  await expect(page.locator('.globo')).toHaveCount(3);
  // En la conversación queda la buena, y lo mío sale al tocarla.
  await boton(page, uno1?.escribe?.pt ?? '').click();
  await expect(page.getByText('Escribiste oi')).toBeVisible();
  // Una de un mensaje recibido que no sabía.
  await page.locator('.leyendo').getByRole('button', { name: 'vai', exact: true }).click();
  await boton(page, 'No la sabía').click();
  await expect(page.locator('.leyendo .marcada')).toHaveText(['vai']);
  await responder(page, dos?.escribe?.pt ?? '');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  expect(await pocoContraste(page)).toEqual([]);
  await boton(page, 'Siguiente').click();
  await expect(page.locator('.globo')).toHaveCount(5);
  await page.reload();
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  await expect(page.locator('.globo')).toHaveCount(5);
  await expect(page.getByText('Quedan 13')).toBeVisible();
  const estrellas = estrellasDe(await bajarCopia(page));
  // *Ir* se marcó, *amanhã* se leyó sin tocar y *que* se escribió.
  expect([estrellas.get(idDe('ir')), estrellas.get(idDe('amanhã')), estrellas.get(idDe('que'))]).toEqual([0, undefined, 1]);
});

test('con el teclado abierto se ve el último mensaje, y el chat acaba leyendo la despedida', async ({ page }) => {
  const texto = uno('chat');
  const pasos = pasosDe(texto);
  await abrirElChat(page, pasos.length - 2);
  await expect(campo(page)).toBeVisible();
  const { width } = page.viewportSize() ?? { width: 400 };
  await page.setViewportSize({ width, height: 440 });
  await expect(page.locator('.leyendo').last().getByRole('button', { name: 'Traducción' })).toBeInViewport({ ratio: 1 });
  for (const pieza of [page.locator('h1'), campo(page), boton(page, 'Comprobar')]) await expect(pieza).toBeInViewport({ ratio: 1 });
  await responder(page, pasos.at(-2)?.escribe?.pt ?? '');
  await boton(page, 'Siguiente').click();
  await expect(page.locator('.leyendo')).toContainText('Boa sorte');
  await boton(page, 'Siguiente').click();
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
  await expect(page.locator('.globo')).toHaveCount(texto.frases.length);
  await boton(page, 'Ver la lista').click();
  await expect(enCaja(page, texto)).toContainText('Hecho');
});

test('en un chat manda «No la sabía», aunque la escriba bien o la marque después de comprobar', async ({ page }) => {
  const pasos = pasosDe(uno('chat'));
  /** Un mensaje en el que una palabra leída también se escribe y otra no. */
  const posicion = pasos.findIndex((p) => {
    const escritas = p.escribe?.entera.palabras.map((x) => x.id) ?? [];
    const leidas = p.leidas.flatMap((f) => f.entera.palabras).map((x) => x.id);
    return leidas.includes(idDe('sogra')) && escritas.includes(idDe('sogra')) && leidas.some((id) => !escritas.includes(id));
  });
  const paso = pasos[posicion];
  const escritas = paso?.escribe?.entera.palabras.map((x) => x.id) ?? [];
  const sola = paso?.leidas.flatMap((f) => f.entera.trozos).find((x) => x.de && 'pt' in x.de && !escritas.includes(x.de.id));
  await abrirElChat(page, posicion);
  const leida = (nombre: string) => page.locator('.leyendo').getByRole('button', { name: nombre, exact: true });
  await leida('sogra').first().click();
  await boton(page, 'No la sabía').click();
  await responder(page, paso?.escribe?.pt ?? '');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  // También se ve en la que se ha escrito.
  await expect(page.locator('.entera .marcada')).toHaveText(['sogra']);
  await leida(sola?.texto ?? '').first().click();
  await boton(page, 'No la sabía').click();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await boton(page, 'Siguiente').click();
  const marcas = (copia: string) => copia.split('\n').filter((l) => l.includes('"tipo":"marca"')).map((l) => (JSON.parse(l) as { elemento: string }).elemento).toSorted();
  const copia = await bajarCopia(page);
  const estrellas = estrellasDe(copia);
  const solaId = sola?.de?.id ?? '';
  expect([estrellas.get(idDe('sogra')), estrellas.get(solaId)]).toEqual([0, 0]);
  expect(marcas(copia)).toEqual([idDe('sogra'), solaId].toSorted());
});

test('en un chat, decir que la tuve bien quita también la marca de lo leído', async ({ page }) => {
  const pasos = pasosDe(uno('chat'));
  const posicion = pasos.findIndex((p) => [p.escribe?.entera, ...p.leidas.map((f) => f.entera)].every((x) => x?.palabras.some((y) => y.id === idDe('sogra'))));
  await abrirElChat(page, posicion);
  await page.locator('.leyendo').getByRole('button', { name: 'sogra', exact: true }).first().click();
  await boton(page, 'No la sabía').click();
  await responder(page, pasos[posicion]?.escribe?.pt ?? '');
  await page.locator('.entera .marcada').click();
  await boton(page, 'Esta la tuve bien').click();
  await expect(page.locator('.marcada')).toHaveCount(0);
  expect(estrellasDe(await bajarCopia(page)).get(idDe('sogra'))).toBe(1);
});

test('elijo nivel y tema, leo un texto largo y toco una palabra que no es del curso', async ({ page }) => {
  const texto = textos.find((x) => x.tipo === 'texto' && x.nivel === 3 && x.tema === 'Viajes');
  if (!texto) throw new Error('falta');
  await page.goto('./');
  await boton(page, 'Textos').click();
  await expect(page.locator('.fila')).toHaveCount(textos.filter((x) => x.tipo === 'texto').length);
  await boton(page, 'Difícil').click();
  await page.getByRole('combobox', { name: 'Tema' }).selectOption('Viajes');
  await expect(page.locator('.fila')).toHaveCount(1);
  expect(await pocoContraste(page)).toEqual([]);
  await enCaja(page, texto).locator('.abre').click();
  const [glosada = '', dice = ''] = Object.entries(texto.glosas)[0] ?? [];
  await page.locator('.leyendo').getByRole('button', { name: new RegExp(`^${glosada}$`, 'i') }).first().click();
  await expect(page.getByRole('dialog')).toContainText(dice);
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await boton(page, 'Terminar').click();
  // Se traduce párrafo a párrafo, y cabe con el teclado abierto.
  await boton(page, 'Traducir este texto').click();
  const { width } = page.viewportSize() ?? { width: 400 };
  await page.setViewportSize({ width, height: 460 });
  for (const pieza of [page.locator('section h1'), campo(page), boton(page, 'Comprobar')]) await expect(pieza).toBeInViewport({ ratio: 1 });
  await responder(page, texto.frases[0]?.pt ?? '');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await boton(page, 'Salir').click();
  // Se acuerda de lo elegido.
  await boton(page, 'Textos').click();
  await expect(boton(page, 'Difícil')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.fila')).toHaveCount(1);
});

test('lo marcado al leer y lo que se dejó a medio escribir siguen ahí al volver, también tras cerrar la app', async ({ page }) => {
  const texto = textos.find((x) => x.tipo === 'texto' && x.nivel === 2);
  if (!texto) throw new Error('falta');
  const traducir = async (): Promise<void> => {
    await boton(page, 'Textos').click();
    await enCaja(page, texto).getByRole('button', { name: 'Traducir' }).click();
  };
  await page.goto('./');
  await boton(page, 'Textos').click();
  await enCaja(page, texto).locator('.abre').click();
  await page.locator('.leyendo .palabra[data-de^=w]').first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'No la sabía' }).click();
  await expect(page.locator('.leyendo .marcada').first()).toBeVisible();
  await page.evaluate(() => { scrollTo(0, 300); });
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByRole('button', { name: /Seguir donde ibas/ })).toContainText(texto.titulo);
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  await expect(page.locator('.leyendo .marcada').first()).toBeAttached();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await boton(page, 'Salir').click();

  await traducir();
  await campo(page).fill('Ontem eu');
  // En un párrafo Intro no lo da por acabado.
  await campo(page).press('Enter');
  await boton(page, 'ã').click();
  await expect(campo(page)).toHaveValue('Ontem eu\nã');
  await boton(page, 'Salir').click();

  // Al acabar de leerlo ya no queda nada apuntado, y lo de traducir sigue.
  await boton(page, 'Textos').click();
  await enCaja(page, texto).locator('.abre').click();
  await expect(page.locator('.leyendo .marcada').first()).toBeAttached();
  await boton(page, 'Terminar').click();
  await boton(page, 'Ver la lista').click();
  await enCaja(page, texto).locator('.abre').click();
  await expect(page.locator('.leyendo').first()).toBeVisible();
  await expect(page.locator('.leyendo .marcada')).toHaveCount(0);
  await boton(page, 'Salir').click();
  await traducir();
  await expect(campo(page)).toHaveValue('Ontem eu\nã');
});

test('en el Libro se busca una frase por dos palabras sueltas, y las de viaje están juntas', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await page.getByRole('searchbox').fill('puerta embarque');
  await expect(page.locator('.caja').filter({ hasText: 'Onde fica o portão de embarque?' })).toBeVisible();
  await boton(page, 'Expresiones').click();
  await page.locator('summary', { hasText: 'Aeropuerto' }).click();
  await expect(page.locator('details[open] .caja')).toHaveCount(curso.expresiones.filter((e) => e.tema === 'Aeropuerto').length);
});
