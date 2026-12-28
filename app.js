// Prueba de usar y tirar. No es la base de la app.
const VERSION = '1';
const PALABRAS = [
  ['noche', 'noite'], ['corazón', 'coração'], ['autobús', 'ônibus'],
  ['mañana (el día siguiente)', 'amanhã'], ['no', 'não'],
  ['lección', 'lição'], ['vaso', 'copo'], ['trabajo', 'trabalho'],
  ['también', 'também'], ['tú', 'você'],
];
const $ = id => document.getElementById(id);

const db = new Promise((ok, mal) => {
  const r = indexedDB.open('prueba', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('respuestas', { autoIncrement: true });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => mal(r.error);
});
async function guardar(x) {
  const t = (await db).transaction('respuestas', 'readwrite');
  t.objectStore('respuestas').add(x);
  return new Promise((ok, mal) => { t.oncomplete = ok; t.onerror = () => mal(t.error); });
}
async function todas() {
  const r = (await db).transaction('respuestas').objectStore('respuestas').getAll();
  return new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
}

let i = 0, viendo = false;
// Las 5 primeras usan un campo normal y las 5 últimas uno de tipo correo,
// que suele apagar el corrector del teclado.
const campo = () => (i < 5 ? $('a') : $('b'));

function pintar() {
  viendo = false;
  $('f').hidden = i >= PALABRAS.length;
  $('fin').hidden = !$('f').hidden;
  $('paso').textContent = i < PALABRAS.length ? `${i + 1} de ${PALABRAS.length} · campo ${i < 5 ? 'A' : 'B'}` : '';
  if (i >= PALABRAS.length) return;
  $('es').textContent = PALABRAS[i][0];
  $('a').hidden = i >= 5; $('b').hidden = i < 5;
  $('res').hidden = true;
  $('ok').textContent = 'Ver traducción';
  campo().value = ''; campo().readOnly = false; campo().focus();
}

$('f').noValidate = true;
$('f').addEventListener('submit', async e => {
  e.preventDefault();
  if (viendo) { i++; pintar(); return; }
  const [es, buena] = PALABRAS[i], tuya = campo().value;
  viendo = true;
  campo().readOnly = true;
  await guardar({ fecha: new Date().toISOString(), campo: i < 5 ? 'A' : 'B', es, buena, tuya, conexion: navigator.onLine, version: VERSION });
  $('buena').textContent = buena;
  $('tuya').textContent = tuya || '(vacío)';
  $('res').hidden = false;
  $('ok').textContent = 'Siguiente';
  estado();
});
$('otra').onclick = () => { i = 0; pintar(); };

$('enviar').onclick = async () => {
  const r = await todas();
  const texto = [`Prueba del móvil, versión ${VERSION}`, navigator.userAgent,
    `Instalada ${$('d1').textContent}. Sin conexión ${$('d2').textContent}. Protegido ${$('d5').textContent}.`, '',
    ...r.map(x => [x.fecha, x.campo, x.conexion ? 'con red' : 'sin red', x.es, x.buena, x.tuya].join(' | '))].join('\n');
  const fichero = new File([texto], 'prueba-portugues.txt', { type: 'text/plain' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [fichero] })) {
      await navigator.share({ files: [fichero] });
      $('aviso').textContent = 'Compartido.';
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(fichero); a.download = fichero.name; a.click();
      $('aviso').textContent = 'Este móvil no deja compartirlo. Lo he descargado.';
    }
  } catch (e) { $('aviso').textContent = e.name === 'AbortError' ? 'Cancelado.' : 'No ha funcionado. ' + e.name; }
};

async function estado() {
  const si = x => (x ? 'sí' : 'no');
  $('d1').textContent = si(matchMedia('(display-mode: standalone)').matches);
  $('d2').textContent = si(navigator.serviceWorker && navigator.serviceWorker.controller);
  $('d3').textContent = si(navigator.onLine);
  $('d4').textContent = (await todas()).length;
  $('d5').textContent = si(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted());
  $('d6').textContent = VERSION;
}
addEventListener('online', estado); addEventListener('offline', estado);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
  navigator.serviceWorker.addEventListener('controllerchange', estado);
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(estado);
pintar(); estado();
