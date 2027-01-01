#!/usr/bin/env bash
set -euo pipefail

pattern='(AKIA[0-9A-Z]{16}|-----BEGIN (RSA|EC|OPENSSH|DSA) PRIVATE KEY-----|postgres(ql)?://[^[:space:]:$]+:[^[:space:]@$]+@|DB_PASSWORD[[:space:]]*=[[:space:]]*[^[:space:]]{8,})'

hits=0
if git ls-files | grep -E '(^|/)\.env(\..+)?$' | grep -v '\.env\.example$'; then
  echo "ERROR: tracked .env secret file detected"
  hits=1
fi

if matches=$(git grep -nE "$pattern" -- . ':!*.example' ':!test/**' ':!scripts/check-secrets.sh' | grep -v 'postgres://u:p@'); then
  echo "$matches"
  echo "ERROR: potential secret pattern found in tracked files"
  hits=1
fi

if [ "$hits" -ne 0 ]; then
  exit 1
fi
echo "OK: no secrets detected"
