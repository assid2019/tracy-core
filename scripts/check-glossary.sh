#!/usr/bin/env bash
# Fails when src/ uses a banned glossary synonym. Patterns: scripts/glossary-banned.txt.
set -euo pipefail
cd "$(dirname "$0")/.."

pattern=$(grep -v -e '^#' -e '^[[:space:]]*$' scripts/glossary-banned.txt | paste -sd '|' -)

if hits=$(grep -rnPi "\b(?:${pattern})\b" src/); then
  echo "Banned glossary synonyms in src/ (see docs/glossary.md):"
  echo "$hits"
  exit 1
fi
echo "Glossary check passed: no banned synonyms in src/."
