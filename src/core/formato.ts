// Qué líneas lleva la copia y qué forma tiene cada una.
import type { Registro } from './conversion';
import type { Ajuste, Datos, Estado, Marca, Nota, Origen, Pieza, Respuesta, Tanda, Vale } from './tipos';

export const FORMATO = 3;

/** Pieza de los datos y nombre de su línea en el fichero. */
export const TIPOS: Record<Pieza, string> = {
  respuestas: 'respuesta',
  notas: 'nota',
  estados: 'estado',
  tandas: 'tanda',
  marcas: 'marca',
  valen: 'vale',
  ajustes: 'ajuste',
};
export const PIEZAS = Object.keys(TIPOS) as Pieza[];

type Prueba = (v: unknown) => boolean;
/** Obliga a que cada campo del tipo tenga su prueba: si se añade uno y falta aquí, no compila. */
type Forma<T> = Record<keyof T, Prueba>;

const texto: Prueba = (v) => typeof v === 'string';
const id: Prueba = (v) => typeof v === 'string' && v !== '';
const si: Prueba = (v) => typeof v === 'boolean';
const entero: Prueba = (v) => Number.isInteger(v) && (v as number) >= 0;
export const esFecha: Prueba = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d/.test(v) && !Number.isNaN(Date.parse(v));
const uno = (...valores: unknown[]): Prueba => (v) => valores.includes(v);
const opcional = (p: Prueba): Prueba => (v) => v === undefined || p(v);
const lista = (p: Prueba): Prueba => (v) => Array.isArray(v) && v.every(p);
const objeto = (v: unknown): v is Registro => typeof v === 'object' && v !== null && !Array.isArray(v);
const conForma = <T>(forma: Forma<T>): Prueba => (v) =>
  objeto(v) && Object.entries<Prueba>(forma).every(([campo, prueba]) => prueba(v[campo]));

const ejercicio = uno('escribir', 'memorizar', 'normas', 'gramatica', 'frases', 'textos', 'chats');
const motivo = uno('no-la-sabia', 'no-me-salio', 'otra', 'mal-escrita', 'gramatica', 'dedo');
const origen: Forma<Origen> = { id, dispositivo: id, perfil: id, fecha: esFecha, version: texto };
const fechaOpcional = opcional(esFecha);

const estado = conForma<Estado>({
  id, estrellas: uno(0, 1, 2, 3), aMano: si, aciertoEnFrase: si,
  primerAcierto: fechaOpcional, ultimoAcierto: fechaOpcional, ultimoFallo: fechaOpcional, vistaEl: fechaOpcional,
  malEscrita: opcional(lista(esFecha)), enfriaEl: fechaOpcional, subioEl: fechaOpcional, seEnfrio: opcional(si),
});

const FORMAS: { [P in Pieza]: Prueba } = {
  respuestas: conForma<Respuesta>({
    ...origen, ejercicio, elemento: id, frase: opcional(id), tanda: opcional(id), es: texto, escrito: texto, reescrito: opcional(texto), buena: texto,
    resultado: uno('bien', 'tildes', 'mal'), norma: opcional(uno('bien', 'mal')),
  }),
  notas: conForma<Nota>({ ...origen, pantalla: texto, elemento: opcional(id), texto }),
  estados: estado,
  tandas: conForma<Tanda>({
    id, ejercicio, material: opcional(id), cola: lista(id), posicion: entero, fase: opcional(texto),
    aciertos: (v) => objeto(v) && Object.values(v).every(entero), falladas: lista(id), inicio: esFecha, fin: fechaOpcional,
  }),
  marcas: conForma<Marca>({
    id, fecha: esFecha, respuesta: id, elemento: id, propuesto: opcional(motivo), motivo: opcional(motivo),
    antes: opcional(estado), despues: opcional(estado),
  }),
  valen: conForma<Vale>({ id, fecha: esFecha, elemento: id, escrito: texto }),
  ajustes: conForma<Ajuste>({ id, valor: texto }),
};

export const formaValida = (pieza: Pieza, r: Registro): boolean => FORMAS[pieza](r);

export const sinDatos = (): Datos => ({
  respuestas: [], notas: [], estados: [], tandas: [], marcas: [], valen: [], ajustes: [],
});
