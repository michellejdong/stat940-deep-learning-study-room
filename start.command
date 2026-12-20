#!/bin/sh
# Double-click to open the STAT 940 study room (Mac). The first time, macOS may ask you to confirm: right-click the file and choose Open.
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  exec python3 serve.py
fi
echo "Python 3 was not found. Install it from https://www.python.org/downloads/ (or with Homebrew: brew install python), then open this file again."
printf "Press Return to close this window. "
read -r _
