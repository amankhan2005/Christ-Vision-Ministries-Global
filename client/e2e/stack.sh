#!/usr/bin/env bash
# Boots a throwaway local stack for E2E: mongod (temp dir) → seed → admin/editor accounts → API :5050 → built site :4173.
# Stripe, Resend and Cloudinary are intentionally NOT configured, so the tests also verify the "not configured" paths.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="${E2E_TMP:-$(mktemp -d)}"
PORT_DB=27998
mkdir -p "$TMP/db"
for port in $PORT_DB 5050 4173; do
  if lsof -iTCP:$port -sTCP:LISTEN >/dev/null 2>&1; then echo "Port $port is already in use — stop the previous stack first." >&2; exit 1; fi
done
mongod --dbpath "$TMP/db" --port $PORT_DB --bind_ip 127.0.0.1 --fork --logpath "$TMP/mongod.log" >/dev/null
cat > "$TMP/e2e.env" <<ENV
NODE_ENV=development
PORT=5050
MONGODB_URI=mongodb://127.0.0.1:$PORT_DB/cvm-e2e
JWT_SECRET=e2e-only-secret-e2e-only-secret-0123456789
CLIENT_URL=http://localhost:4173
API_PUBLIC_URL=http://localhost:5050
LOG_REQUESTS=false
ENV
cd "$ROOT/server"
node --env-file="$TMP/e2e.env" scripts/seed.js
ADMIN_PASSWORD='E2eAdminPassw0rd' node --env-file="$TMP/e2e.env" scripts/createAdmin.js --email admin@cvm.test --name "Test Admin" --role superadmin --reset || true
ADMIN_PASSWORD='E2eEditorPassw0rd' node --env-file="$TMP/e2e.env" scripts/createAdmin.js --email editor@cvm.test --name "Test Editor" --role editor --reset || true
nohup node --env-file="$TMP/e2e.env" server.js > "$TMP/api.log" 2>&1 < /dev/null &
cd "$ROOT/client"
npm run build > "$TMP/build.log" 2>&1
nohup npx vite preview --port 4173 --strictPort > "$TMP/preview.log" 2>&1 < /dev/null &
# wait until both servers answer
for _ in $(seq 1 30); do curl -sf localhost:5050/api/health >/dev/null && curl -sf localhost:4173/ >/dev/null && break; sleep 1; done
echo "Stack ready (logs in $TMP). Stop with: pkill -f 'e2e.env server.js'; pkill -f 'vite preview'; mongod --dbpath $TMP/db --shutdown"
