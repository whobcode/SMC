#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
CONFIG="wrangler.jsonc"
npx wrangler whoami >/dev/null 2>&1 || npx wrangler login
if grep -q '<D1_DATABASE_ID>' "$CONFIG"; then
  echo "==> Creating D1 database smc-db"
  ID=$(npx wrangler d1 create smc-db 2>&1 | grep -oE '[0-9a-f-]{36}' | head -1)
  [ -n "$ID" ] && sed -i.bak "s/<D1_DATABASE_ID>/$ID/" "$CONFIG" && rm -f "$CONFIG.bak" && echo "==> database_id=$ID" || echo "!! create D1 manually, paste id into $CONFIG"
fi
echo "==> Applying schema"
npx wrangler d1 execute smc-db --file=./schema.sql || true
npx wrangler d1 execute smc-db --remote --file=./schema.sql || true
echo "==> Done. Deploy: npm run deploy"
