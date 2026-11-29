# Run interactively from the repository root.
(
set -euo pipefail
ROOT="$PWD"
if [ ! -f "$ROOT/dev/mock-broker.mjs" ]; then
  echo "Run nix develop from the Recipiz repository root." >&2
  exit 1
fi
SESSION="recipiz-dev-$(printf '%s' "$ROOT" | sha256sum | cut -c1-12)"
if tmux has-session -t "=$SESSION" 2>/dev/null; then
  tmux attach-session -t "=$SESSION"
  exit
fi

# Private, temporary state: never touch the system database or existing .postgres.
STATE="$(mktemp -d /tmp/recipiz-dev.XXXXXXXX)"
export PGDATA="$STATE/postgres"
export PGHOST="$STATE"
export PGPORT=5432
export PGDATABASE=recipiz
export PGUSER=recipiz
export RECIPIZ_FRONTEND_URL=http://127.0.0.1:5173
export RECIPIZ_BACKEND_PORT=3000
export RECIPIZ_AUTH_PORTAL="$RECIPIZ_FRONTEND_URL"
export RECIPIZ_REGISTRATION_SOCKET="$STATE/broker.sock"

cleanup() {
  tmux kill-session -t "=$SESSION" 2>/dev/null || true
  if [ -n "${BROKER_PID:-}" ]; then kill "$BROKER_PID" 2>/dev/null || true; wait "$BROKER_PID" 2>/dev/null || true; fi
  if pg_ctl status -D "$PGDATA" >/dev/null 2>&1; then pg_ctl -D "$PGDATA" stop -m fast || return; fi
  rm -rf -- "$STATE"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

(cd backend && npm ci)
(cd frontend && npm ci)
initdb --no-locale --encoding=UTF8 -U recipiz "$PGDATA"
pg_ctl -D "$PGDATA" -o "-p $PGPORT -k $PGHOST -c listen_addresses=''" -l "$STATE/postgres.log" -w start
createdb recipiz
psql -v ON_ERROR_STOP=1 -f sql/init_dev.sql
node backend/insert_data.js

node dev/mock-broker.mjs &
BROKER_PID=$!
for _ in $(seq 1 50); do
  [ -S "$RECIPIZ_REGISTRATION_SOCKET" ] && break
  kill -0 "$BROKER_PID" || exit 1
  sleep .1
done
test -S "$RECIPIZ_REGISTRATION_SOCKET"

tmux new-session -d -s "$SESSION" -n dev -c "$ROOT/backend" 'sleep infinity'
# tmux server may predate this shell; set the environment explicitly for every child.
# Initial backend pane is restarted with the session environment below.
for var in PGDATA PGHOST PGPORT PGDATABASE PGUSER RECIPIZ_FRONTEND_URL RECIPIZ_BACKEND_PORT RECIPIZ_AUTH_PORTAL RECIPIZ_REGISTRATION_SOCKET PATH; do
  tmux set-environment -t "$SESSION" "$var" "${!var}"
done
tmux respawn-pane -k -t "$SESSION:dev.0" -c "$ROOT/backend" 'node --watch index.js'
tmux split-window -h -t "$SESSION:dev" -c "$ROOT/frontend" 'npm run dev'
tmux split-window -v -t "$SESSION:dev.0" 'psql'
tmux split-window -v -t "$SESSION:dev.1" "tail -F '$STATE/postgres.log'"
tmux select-layout -t "$SESSION:dev" tiled
echo "Recipiz DEV: $RECIPIZ_FRONTEND_URL — admin / raph / raph2, password dev-password"
tmux attach-session -t "$SESSION"
)
