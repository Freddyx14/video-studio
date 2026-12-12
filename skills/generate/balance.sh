#!/usr/bin/env bash
# Show remaining kie.ai credit balance. Reads KIE_API_KEY from .env (never prints it).
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# .env is read as plain NAME=value lines, never run as shell: a line in it cannot run a command.
env_value() {
  [ -f "$SKILL_DIR/.env" ] || return 0
  sed -n "s/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}$1[[:space:]]*=[[:space:]]*//p" "$SKILL_DIR/.env" | tail -n 1 | tr -d '\r' | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}
for NAME in KIE_API_KEY GENERATIONS_DIR SEEDANCE25_CPS; do
  VALUE=$(env_value "$NAME")
  if [ -n "$VALUE" ]; then export "$NAME=$VALUE"; fi
done
# The key reaches curl through a file descriptor, never its command line, where any user of this computer could read it (ps).
kie_curl() { curl -H @<(printf 'Authorization: Bearer %s\n' "$KIE_API_KEY") "$@"; }
# A result is fetched only over https, redirects included, and only up to 2 GB.
fetch_result() {
  case "$1" in https://*) ;; *) echo "kie.ai named a result address that is not https: $1" >&2; return 1 ;; esac
  curl -sS --fail -L --proto =https --proto-redir =https --max-filesize 2000000000 "$1" -o "$2"
}

RESP=$(kie_curl -s -m 15 "https://api.kie.ai/api/v1/chat/credit")
python3 - "$RESP" <<'PY'
import json,sys
try:
    cr=float(json.loads(sys.argv[1]).get("data",0))
except Exception:
    print("Could not read balance. Raw:", sys.argv[1]); raise SystemExit(1)
usd=cr/1000*5  # ~$5 per 1,000 credits, 1 credit = half a cent
print(f"kie.ai balance: {cr:.0f} credits  (~${usd:.2f})")
print(f"  stills (10cr)                        : ~{int(cr//10)}")
print(f"  10s 1080p Pro clips  (video 140cr)   : ~{int(cr//140)}   [finished w/ still 150cr: ~{int(cr//150)}]")
print(f"  10s 1080p Lite clips (video 100cr)   : ~{int(cr//100)}   [finished w/ still 110cr: ~{int(cr//110)}]")
PY
