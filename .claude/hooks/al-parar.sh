#!/bin/sh
# No deja terminar con cambios que no pasan la comprobación, confirmados o no, ni con algo sin subir.
entrada=$(cat)
printf '%s' "$entrada" | grep -Eq '"stop_hook_active" *: *true' && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
cambios=$(git status --porcelain)
sin_subir=$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
[ -z "$cambios" ] && [ "$sin_subir" = 0 ] && exit 0
if ! salida=$(npm run check 2>&1); then
  printf '%s\n' "$salida" | tail -40 >&2
  exit 2
fi
if [ "$sin_subir" != 0 ]; then
  echo "La comprobación pasa, pero hay $sin_subir commits sin subir a GitHub. Súbelos o di por qué no." >&2
  exit 2
fi
exit 0
