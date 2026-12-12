#!/usr/bin/env bash
# Animate an approved still on kie.ai, image->video, 1080p vertical.
# Reads KIE_API_KEY from .env itself.
# Usage: animate.sh <still.png> [motion_prompt] [model_key] [duration]
#   model_key : pro (default, Seedance 1.0 Pro) | lite (Seedance 1.0 Lite) | 2.5 (Seedance 2.5, explicit only)
#   duration  : Seedance 1.0 -> "5" or "10" only.  2.5 -> any integer seconds.
# Resolution is fixed at 1080p. If a request cannot be served at 1080p the
# script stops rather than dropping resolution.
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

STILL="${1:?Usage: animate.sh <still.png> [motion] [model_key: pro|lite|2.5] [duration]}"
MOTION="${2:-slow push in, subtle parallax, gentle morning light, no text}"
MODEL_KEY="${3:-pro}"
DUR="${4:-10}"   # Seedance 1.0 default is 10s
RES="1080p"   # hard floor — do not change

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
if [ -z "${KIE_API_KEY:-}" ] || [ "$KIE_API_KEY" = "your_kie_key_here" ]; then
  echo "ERROR: KIE_API_KEY missing/placeholder in .env"; exit 1
fi

OUT_DIR="${GENERATIONS_DIR:-$HOME/faceless/generations}"
mkdir -p "$OUT_DIR"

# --- resolution floor ---
if [ "$RES" != "1080p" ]; then
  echo "STOP: resolution floor is 1080p."; exit 1
fi

# --- model routing + per-second credit rate ---
FAMILY="v1"   # v1 (Seedance 1.0) or v25 (Seedance 2.5)
case "$MODEL_KEY" in
  pro)  MODEL="bytedance/v1-pro-image-to-video";  CPS=14; FAMILY="v1" ;;
  lite) MODEL="bytedance/v1-lite-image-to-video"; CPS=10; FAMILY="v1" ;;
  2.5|seedance-2-5)
        MODEL="bytedance/seedance-2-5"; FAMILY="v25"
        # 2.5 must be quoted from kie's live 1080p rate.
        CPS="${SEEDANCE25_CPS:-}"
        if [ -z "$CPS" ]; then
          echo "STOP: Seedance 2.5 must be quoted at kie's live 1080p rate."
          echo "      Set SEEDANCE25_CPS=<credits_per_second> from kie pricing, then re-run."
          exit 1
        fi ;;
  *) echo "STOP: unknown model key '$MODEL_KEY' (use pro | lite | 2.5)"; exit 1 ;;
esac

# --- numbers are checked before any arithmetic: shell arithmetic would run a command hidden in one ---
if ! [[ $DUR =~ ^[0-9]{1,3}([.][0-9]{1,3})?$ ]]; then echo "STOP: duration must be a number of seconds, like 5 or 10 (got '$DUR'). Nothing was spent."; exit 1; fi
if ! [[ $CPS =~ ^[0-9]{1,4}$ ]]; then echo "STOP: the credit rate must be a whole number of credits per second (got '$CPS'). Nothing was spent."; exit 1; fi

# --- duration: Seedance 1.0 accepts 5 or 10 only. Round (don't fail) and say so. ---
if [ "$FAMILY" = "v1" ]; then
  if [ "$DUR" != "5" ] && [ "$DUR" != "10" ]; then
    NEWDUR=$(python3 -c 'import sys; print(10 if float(sys.argv[1]) >= 7.5 else 5)' "$DUR" 2>/dev/null || echo 10)
    echo "NOTE: Seedance 1.0 supports only 5s or 10s. Requested ${DUR}s -> rounded to ${NEWDUR}s."
    DUR="$NEWDUR"
  fi
fi

if ! [[ $DUR =~ ^[0-9]{1,3}$ ]]; then echo "STOP: Seedance 2.5 takes a whole number of seconds (got '$DUR'). Nothing was spent."; exit 1; fi
COST_CREDITS=$((CPS * DUR))
COST_USD=$(python3 -c 'import sys; print(f"{int(sys.argv[1])/1000*5:.2f}")' "$COST_CREDITS")

# The video model gets the still exactly as checked below: it is uploaded just before the job is sent (see "approved still").

BASENAME="$(basename "${STILL%.png}")_video"
# The clip and its log get their own name: with the still's name, the clip's log (<name>.json) would replace the still's,
# whose hosted_url is how the still is found again.
MP4_PATH="${OUT_DIR}/${BASENAME}.mp4"

# --- pre-animate QA: the clip inherits the still's dimensions, so each still must be EXACTLY 1080x1920 ---
gate_1080x1920() {
  local f="$1" label="$2" gw gh d
  read gw gh < <(python3 - "$f" <<'PY'
import struct,sys
try:
    with open(sys.argv[1],'rb') as fh:
        fh.read(16); w,h=struct.unpack('>II',fh.read(8)); print(w,h)
except Exception:
    print("0 0")
PY
)
  if [ "${gw:-0}" = "0" ]; then
    if command -v ffprobe >/dev/null 2>&1; then
      d=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of default=nw=1:nk=1 "$f" 2>/dev/null | tr '\n' ' ')
      gw=$(echo "$d" | awk '{print $1}'); gh=$(echo "$d" | awk '{print $2}')
    elif command -v sips >/dev/null 2>&1; then
      gw=$(sips -g pixelWidth "$f" 2>/dev/null | awk '/pixelWidth/{print $2}')
      gh=$(sips -g pixelHeight "$f" 2>/dev/null | awk '/pixelHeight/{print $2}')
    fi
  fi
  if [ -z "${gw:-}" ] || [ "${gw:-0}" = "0" ]; then
    echo "!!! WARNING: could not read ${label} dimensions (need python3, ffprobe, or sips). Skipping its 1080x1920 gate." >&2
  elif [ "$gw" != "1080" ] || [ "$gh" != "1920" ]; then
    echo "STOP: ${label} is ${gw}x${gh}, must be exactly 1080x1920 (the clip inherits the still's dimensions). Resize first. Nothing was spent."
    exit 1
  else
    echo "Still QA: ${label} ${gw}x${gh} = 1080x1920 OK"
  fi
}
gate_1080x1920 "$STILL" "still"

# --- pre-flight balance gate: refuse if you can't afford the clip ---
BAL_RESP=$(kie_curl -s -m 15 "https://api.kie.ai/api/v1/chat/credit")
BALANCE=$(printf '%s' "$BAL_RESP" | python3 -c 'import json,sys;print(int(float(json.load(sys.stdin).get("data",0))))' 2>/dev/null || echo "")
if [ -n "$BALANCE" ]; then
  echo "Balance: ${BALANCE} credits  |  this clip needs ${COST_CREDITS}"
  if [ "$BALANCE" -lt "$COST_CREDITS" ]; then
    echo "STOP: insufficient credits (${BALANCE} < ${COST_CREDITS}). Top up first. Nothing was spent."; exit 1
  fi
  echo "After this clip you'd have ~$((BALANCE - COST_CREDITS)) credits left."
else
  echo "WARN: could not read balance (continuing; kie.ai will still reject if short)."
fi

# --- approved still: send the model the file that passed the check above, byte for byte. The draft's hosted_url is the
# picture before draft-image.sh fitted it to 1080x1920, and misses any change made to the still since. It goes through
# kie.ai's documented file upload (https://docs.kie.ai/file-upload-api/quickstart): host kieai.redpandaai.co, the same API
# key, free, and kie.ai deletes the file 24 hours after upload. The name carries a hash of the picture: kie.ai overwrites a
# file of the same name and may serve the old one from its cache for a while, so an edited still gets a new name.
# curl reads -F values as its own syntax (a "," ";" or quote in the path changes what it sends), so the path is quoted and
# escaped and the other fields go as literal strings. Anything but an HTTP 200 reply with an https address stops here. ---
STILL_HASH=$(python3 -c 'import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest()[:12])' "$STILL")
STILL_Q=${STILL//\\/\\\\}; STILL_Q=${STILL_Q//\"/\\\"}
UPLOAD_NAME="$(basename "${STILL%.png}" | tr -c 'A-Za-z0-9._\n-' '_')-${STILL_HASH}.png"
UPLOAD=$(kie_curl -sS -w '\n%{http_code}' -X POST "https://kieai.redpandaai.co/api/file-stream-upload" \
  -F "file=@\"${STILL_Q}\";type=image/png" --form-string "uploadPath=contentskills/stills" --form-string "fileName=${UPLOAD_NAME}") || UPLOAD=""
UPLOAD_HTTP=${UPLOAD##*$'\n'}; UPLOAD_BODY=${UPLOAD%$'\n'*}
STILL_URL=$(printf '%s' "$UPLOAD_BODY" | python3 -c 'import json,sys
d=json.load(sys.stdin); u=(d.get("data") or {}).get("downloadUrl")
print(u if (d.get("success") is True or d.get("code") == 200) and isinstance(u, str) and u.startswith("https://") else "")' 2>/dev/null || true)
if [ "$UPLOAD_HTTP" != "200" ] || [ -z "$STILL_URL" ]; then echo "STOP: could not upload the still to kie.ai (HTTP ${UPLOAD_HTTP:-none}). Nothing was spent."; echo "$UPLOAD_BODY"; exit 1; fi
echo "Uploaded the approved still: $STILL_URL"

echo "Animating $BASENAME  ($MODEL, ${RES}, ${DUR}s = ${COST_CREDITS} credits ~\$${COST_USD}) ..."

# --- request body: field names differ by family ---
if [ "$FAMILY" = "v1" ]; then
  # Seedance 1.0: image_url (single string), duration STRING "5"/"10", no aspect_ratio (derives from image)
  REQ=$(python3 - "$MODEL" "$MOTION" "$STILL_URL" "$DUR" "$RES" <<'PY'
import json,sys
model,prompt,url,dur,res=sys.argv[1:6]
print(json.dumps({"model":model,"input":{
  "prompt":prompt,"image_url":url,"resolution":res,"duration":str(dur),"camera_fixed":False}}))
PY
)
else
  # Seedance 2.5: first_frame_url, aspect_ratio "adaptive", duration numeric
  REQ=$(python3 - "$MODEL" "$MOTION" "$STILL_URL" "$DUR" "$RES" <<'PY'
import json,sys
model,prompt,url,dur,res=sys.argv[1:6]
print(json.dumps({"model":model,"input":{
  "prompt":prompt,"first_frame_url":url,"aspect_ratio":"adaptive","resolution":res,"duration":int(dur)}}))
PY
)
fi

CREATE=$(kie_curl -s -X POST "https://api.kie.ai/api/v1/jobs/createTask" \
  -H "Content-Type: application/json" -d "$REQ")
TASK_ID=$(printf '%s' "$CREATE" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("data",{}).get("taskId",""))' 2>/dev/null || true)
if [ -z "$TASK_ID" ]; then echo "Create failed:"; echo "$CREATE"; exit 1; fi
# kie.ai takes the credits once it accepts the job: record it now, at the quote, so the budget gate counts it even if this
# script stops before the clip is saved. Settled below (ledger.py).
LEDGER="${OUT_DIR}/ledger.json"
LEDGER_FAILED=""      # set when the ledger could not record this job: the run then ends with ACCOUNTING ERROR, not DONE
ledger() { python3 "$SKILL_DIR/ledger.py" "$@" >/dev/null || { LEDGER_FAILED=1; echo "ACCOUNTING ERROR: could not update the ledger ($LEDGER) for task $TASK_ID." >&2; }; }
# A job kie.ai accepted and this script then lost track of ends the run with exit 1. If the ledger does not hold it
# either, the next budget check would miss it: that ends with ACCOUNTING ERROR and exit 3, as a saved result does.
lost() { if [ -n "$LEDGER_FAILED" ]; then echo "ACCOUNTING ERROR: kie.ai accepted task $TASK_ID, but it is not recorded correctly in $LEDGER. Add or settle it by hand (ledger.py) before any other paid run."; exit 3; fi; exit 1; }
ledger submit "$LEDGER" "$TASK_ID" "$MODEL" video "$COST_CREDITS" "$BASENAME"
echo "taskId: $TASK_ID  — polling every 15s (video takes longer) ..."

URL=""; ACTUAL=""
for i in $(seq 1 40); do
  sleep 15
  Q=$(kie_curl -s "https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${TASK_ID}")
  STATE=$(printf '%s' "$Q" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("data",{}).get("state",""))' 2>/dev/null || true)
  echo "  [$i] state=$STATE"
  if [ "$STATE" = "success" ]; then
    URL=$(printf '%s' "$Q" | python3 -c 'import json,sys;d=json.load(sys.stdin);rj=d["data"].get("resultJson") or "{}";import json as j;r=j.loads(rj) if isinstance(rj,str) else rj;u=r.get("resultUrls") or r.get("resultUrl") or [];print(u[0] if isinstance(u,list) and u else (u if isinstance(u,str) else ""))' 2>/dev/null || true)
    ACTUAL=$(printf '%s' "$Q" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("data",{}).get("creditsConsumed",""))' 2>/dev/null || true)
    [[ $ACTUAL =~ ^[0-9]{1,7}([.][0-9]{1,6})?$ ]] || ACTUAL=""      # not a number: the quote stands
    ledger settle "$LEDGER" "$TASK_ID" done "$ACTUAL"
    break
  fi
  if [ "$STATE" = "fail" ]; then ledger settle "$LEDGER" "$TASK_ID" failed; echo "Generation failed (kie.ai gives its credits back):"; echo "$Q"; exit 1; fi
done
if [ -z "$URL" ] && [ "$STATE" = "success" ]; then echo "The clip is made and paid for, but its address could not be read. Find it under task $TASK_ID at https://kie.ai/logs:"; echo "$Q"; lost; fi
if [ -z "$URL" ]; then echo "No result yet (stopped polling). Until it is settled the job counts at its quoted cost: look up task $TASK_ID at https://kie.ai/logs."; lost; fi

echo "Downloading -> $MP4_PATH"
fetch_result "$URL" "$MP4_PATH" || { echo "The download failed. The clip is made and paid for: download it from $URL"; lost; }

# actual billed credits if kie reported them, else the quote
BILLED="$COST_CREDITS"
# What kie.ai reports is read as a number, never as code: a reply cannot run anything here.
if [ -n "${ACTUAL:-}" ]; then BILLED=$(python3 -c 'import sys,math; v=float(sys.argv[1]); assert math.isfinite(v) and 0 <= v < 1e6; print(int(round(v)))' "$ACTUAL" 2>/dev/null || echo "$COST_CREDITS"); fi
BILLED_USD=$(python3 -c 'import sys; print(f"{int(sys.argv[1])/1000*5:.2f}")' "$BILLED")

ISO="$(date -u +%Y-%m-%dT%H:%M:%SZ)"; LEDGER="${OUT_DIR}/ledger.json"
python3 - "$MP4_PATH" "$BASENAME" "$MOTION" "$URL" "$BILLED" "$BILLED_USD" "$ISO" "$LEDGER" "$STILL_URL" "$MODEL" "$RES" "$DUR" <<'PY'
import json,sys,pathlib
mp4,base,prompt,url,cc,cu,iso,ledger,still,model,res,dur=sys.argv[1:13]
cc=int(cc); cu=float(cu)
pathlib.Path(mp4).with_suffix(".json").write_text(json.dumps({
 "model":model,"type":"video","prompt":prompt,"preset":"pov",
 "source_still_url":still,"params":{"resolution":res,"duration":int(dur)},
 "hosted_url":url,"cost_credits":cc,"cost_usd":cu,"created":iso},indent=2))
PY
python3 "$SKILL_DIR/ledger.py" total "$LEDGER" || true      # the ledger already has this job (ledger.py, when kie.ai accepted it)

echo "SAVED=$MP4_PATH"
echo "QUOTED=${COST_CREDITS} credits (~\$${COST_USD})"
echo "BILLED=${BILLED} credits (~\$${BILLED_USD})"

# --- post-download QA: confirm vertical and >=1080 on the short side ---
if command -v ffprobe >/dev/null 2>&1; then
  DIMS=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of default=nw=1:nk=1 "$MP4_PATH" | tr '\n' ' ' || true)
  W=$(echo "$DIMS" | awk '{print $1}'); H=$(echo "$DIMS" | awk '{print $2}')
  echo "DIMENSIONS=${W}x${H}"
  python3 - "$W" "$H" <<'PY'
import sys
w,h=int(sys.argv[1]),int(sys.argv[2]); short=min(w,h)
print("ORIENTATION=vertical OK" if h>w else f"ORIENTATION=WRONG (not vertical, {w}x{h})")
print("RESOLUTION=1080p+ OK" if short>=1080 else f"RESOLUTION=BELOW FLOOR (short side {short} < 1080)")
PY
fi
if command -v ffmpeg >/dev/null 2>&1; then
  ffmpeg -y -v error -i "$MP4_PATH" -frames:v 1 "${MP4_PATH%.mp4}_frame.png" && echo "FRAME=${MP4_PATH%.mp4}_frame.png"
fi
# A paid job missing from the ledger would let the next budget check see less spend than there was: the result is saved,
# but the run does not end as a success.
if [ -n "$LEDGER_FAILED" ]; then echo "ACCOUNTING ERROR: the result is saved, but task $TASK_ID is not recorded correctly in $LEDGER. Add or settle it by hand (ledger.py) before any other paid run."; exit 3; fi
echo "DONE"
