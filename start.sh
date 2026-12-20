#!/bin/sh
# Opens the STAT 940 study room (Linux and Mac terminals):  sh start.sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  exec python3 serve.py "$@"
fi
echo "Python 3 was not found. Install it with your package manager, then run this again."
exit 1
