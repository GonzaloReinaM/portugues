#!/bin/sh
# Cuenta los mensajes y cada cinco recuerda lanzar al arquitecto.
f="$CLAUDE_PROJECT_DIR/.claude/.contador"
n=$(( $(cat "$f" 2>/dev/null || echo 0) + 1 ))
echo "$n" > "$f"
[ $((n % 5)) -eq 0 ] && echo "Toca revisión: lanza el agente arquitecto y cuenta al usuario lo que encuentre."
exit 0
