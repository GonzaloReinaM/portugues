#!/bin/sh
# No deja terminar si hay cambios que no pasan la comprobación.
entrada=$(cat)
case "$entrada" in *'"stop_hook_active":true'*) exit 0 ;; esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -z "$(git status --porcelain)" ] && exit 0
salida=$(npm run check 2>&1) && exit 0
printf '%s\n' "$salida" | tail -40 >&2
exit 2
