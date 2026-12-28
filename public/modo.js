// Antes de pintar nada, el modo elegido. Lo apunta src/ui/modo.ts. Así no hay un fogonazo del otro color.
try {
  const modo = localStorage.getItem('tema');
  if (modo === 'claro' || modo === 'oscuro') document.documentElement.dataset.tema = modo;
} catch { /* Sin este recuerdo se pinta como el móvil y la app lo corrige al arrancar. */ }
