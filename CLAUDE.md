# App de portugués

App web instalable, sin servidor, para una persona en Android. El repositorio es **público**.

## Comandos
- `npm run check` comprueba contenido, tipos, estilo, pruebas, compilación, código muerto y duplicado.
- `npm run horas` repite las pruebas de `src/core/` en hora de Madrid, São Paulo y Shanghái. Va dentro de `check`.
- `npm run e2e -- --trace off` hace el recorrido en tamaño de móvil y sin red.
- `npm run dev` para desarrollar.

## Estructura
- `content/` fuentes en CSV. `scripts/` las valida y genera `src/generado/` (no se edita).
- `src/app/` arranque y navegación. `src/features/` una carpeta por función.
- `src/core/` lógica sin pantalla. `src/storage/` única puerta a la base de datos.
- `src/i18n/es.json` todos los textos. `src/ui/` componentes y estilos.

## Reglas
- Qué hace la app lo manda la especificación, y cómo se programa, las bases. Las dos están en el brain
  (`30-personal/portugues/especificacion.md` y `bases.md`). Lo que no esté ahí se pregunta.
- Antes de cambiar algo que ya funciona o que no se ha pedido, se pregunta.
- Nada personal en este repositorio: ni nombres, ni resultados, ni ficheros descargados.
- Ni texto, ni colores, ni lecciones dentro del código. Nunca `innerHTML`.
- Los id de contenido no cambian ni se reutilizan. Lo que sobra se marca `retirada`.
- La base de datos solo cambia añadiendo un paso en `src/storage/db.ts`, con su prueba.
- Un error se reproduce en una prueba antes de arreglarlo. No se ablanda ni se borra una prueba sin preguntar.
- Una función cada vez, con commit. Al terminar, `PROGRESS.md` al día.
- Una función está hecha con `check` y `e2e` en verde y probada por el usuario en su móvil.

## Arquitecto
Cada 4 o 5 mensajes de construcción se lanza el agente `arquitecto`, que revisa en crítico sin tocar nada.
Sus hallazgos se le cuentan al usuario antes de arreglar.
