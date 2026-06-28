#!/usr/bin/env bash
# Bash
set -euo pipefail
for f in samples/*; do
  printf '%s\t%s bytes\n' "$f" "$(stat -c%s "$f")"
done
