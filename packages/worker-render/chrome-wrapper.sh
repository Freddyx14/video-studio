#!/bin/sh
# What the pipeline runs as "Chrome" inside the worker image (CHROME_PATH).
#
#   CHROME_BIN                 the real chrome-headless-shell
#   CHROME_SANDBOX=1           keep Chrome's own sandbox (needs the seccomp profile in seccomp/chrome.json)
#   CONTENTSKILLS_EGRESS_PROXY the worker's filtering proxy: pages reach public sites only
set -e
flags="--disable-dev-shm-usage"
[ "$CHROME_SANDBOX" = "1" ] || flags="$flags --no-sandbox"
[ -z "$CONTENTSKILLS_EGRESS_PROXY" ] || flags="$flags --proxy-server=$CONTENTSKILLS_EGRESS_PROXY"
# shellcheck disable=SC2086
exec "$CHROME_BIN" $flags "$@"
