# App de portugués

App web instalable, sin servidor, para una persona en Android. El repositorio es **público**.

## Comandos
- `npm run check` comprueba contenido, tipos, estilo, pruebas, compilación, código muerto y duplicado.
- `npm run horas` repite las pruebas de `src/core/` en hora de Madrid, São Paulo y Shanghái. Va dentro de `check`.
- `npm run e2e -- --trace off` pasa todos los recorridos en tamaño de móvil y sin red. Con un nombre detrás, solo esos: `npm run e2e -- --trace off pregunta ver`.
- `npm run material -- <carpeta>` trae el material del brain a `content/`. Qué se publica lo dice `content/seleccion.json`. Lo que sale del material se corrige allí, no aquí.
- `npm run registrar` apunta en `content/ids-publicados.txt` los id nuevos. No cambia los que ya están.
- `npm run version-nueva` sube el número de versión. Hace falta en cada subida.
- `npm run dev` para desarrollar.

## Estructura
- `content/` fuentes en CSV. `scripts/` las valida y genera `src/generado/` (no se edita).
- `src/app/` arranque y navegación. `src/features/` una carpeta por función.
- `src/core/` lógica sin pantalla. `src/storage/` única puerta a la base de datos.
- `src/i18n/es.json` todos los textos. `src/ui/` componentes y estilos.

## Antes de tocar nada
1. `PROGRESS.md` dice por qué paso vamos.
2. La ficha de ese paso, en el plan (`30-personal/portugues/plan-pasos.md` del brain). Sin ficha no se programa: primero se escribe.
3. Los apartados de `especificacion.md` que diga la ficha. Es el único documento que manda en qué hace la app.
   Cómo se programa está en `bases.md`, en la misma carpeta. Lo que no esté ahí se pregunta.

## Reglas
- Un paso cada vez. El siguiente no empieza hasta que el usuario lo diga.
- Antes de cambiar algo que ya funciona o que no se ha pedido, se pregunta.
- La base de datos, las estrellas, la importación y el registro de id solo se tocan si la ficha lo dice.
- La base solo cambia añadiendo un paso en `src/storage/pasos.ts`, con su prueba. Una versión que la cambia no se revierte: se arregla con otra.
- Al cambiar la base se guarda antes en `e2e/versiones/` la última versión publicada, compilada, y se añade a `e2e/actualizar.spec.ts`.
- Un error se reproduce en una prueba antes de arreglarlo. No se ablanda, se salta ni se borra una prueba sin preguntar.
- Una prueba nueva se demuestra rompiendo a propósito lo que vigila y viendo que salta.
- Si las comprobaciones no pasan tras dos intentos, se para y se cuenta.
- Si una barrera salta, se arregla el código y no la barrera.
- Nada personal en este repositorio: ni nombres, ni resultados, ni ficheros descargados.
- Los id de contenido no cambian ni se reutilizan. Lo que sobra se marca `retirada`.
- Aquí se pasan `check` y los recorridos de lo que se ha tocado. Todos los pasa GitHub, una vez por paso, y si uno falla no se publica.
- Se pasan todos también aquí si se toca `src/storage/`, la copia, la conversión, la emergencia o la actualización de la app.
- Una regla se prueba en `src/core/`, sin abrir la app. Un recorrido es solo para lo que no se puede ver de otra forma, y empieza lo más cerca posible de lo que prueba.
- Construido es con GitHub en verde y publicado. Hecho, cuando además el usuario ha mirado lo suyo.
- Al acabar: qué se ha hecho, qué se ha comprobado, qué mira el usuario, qué queda dudoso y cuánto falta.

## Barreras que saltan solas
- `check` para con código duplicado o muerto, textos o colores sueltos en pantalla, HTML, importaciones entre capas o
  funciones, pruebas saltadas, y un id que cambia de palabra, desaparece o no está registrado.
- Al subir, `.githooks/pre-push` pasa `check` y mira que el número de versión haya subido. Se activa con `npm install`.
- Al terminar, `.claude/hooks/al-parar.sh` pasa `check` y avisa de lo que falta por subir. Solo si la sesión se abre en este repositorio.
- GitHub pasa `check` y `e2e` antes de publicar.

## Arquitecto
Al cerrar cada bloque del plan se lanza el agente `arquitecto`, que revisa en crítico sin tocar nada.
Sus hallazgos se le cuentan al usuario antes de arreglar.
