set -euo pipefail

root="$PWD"
work="$(mktemp -d /tmp/recipiz-dev.XXXXXXXX)"

# PostgreSQL
export PGDATA="$work/postgres"
export PGHOST="$work"
export PGPORT=5432
export PGDATABASE=recipiz

# Recipiz
export RECIPIZ_FRONTEND_URL="http://127.0.0.1:5173"
export RECIPIZ_BACKEND_PORT=3000

# Mock authentication
export VITE_AUTH_LOGIN_URL="/_auth/login"
export VITE_AUTH_LOGOUT_URL="/_auth/logout"
export VITE_AUTH_ME_URL="/_auth/me"

# Isolated tmux server
tmux_dev() {
  tmux -S "$work/tmux.sock" "$@"
}

cleanup() {
  echo "Stopping Recipiz..."

  tmux_dev kill-server 2>/dev/null || true

  if pg_ctl status -D "$PGDATA" >/dev/null 2>&1; then
    pg_ctl -D "$PGDATA" stop -m fast
  fi

  rm -rf "$work"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# Install npm dependencies
for dir in backend frontend; do
  echo "Installing $dir dependencies..."
  (cd "$root/$dir" && npm install)
done

# Initialize PostgreSQL
initdb \
  -D "$PGDATA" \
  -U "$USER" \
  --auth=trust \
  --no-locale \
  --encoding=UTF8

pg_ctl \
  -D "$PGDATA" \
  -o "-h '' -p $PGPORT -k $PGHOST -c log_statement=all" \
  -l "$work/postgres.log" \
  -w start

# Database and role
createuser -U "$USER" recipiz
createdb -U "$USER" -O recipiz recipiz

export PGUSER=recipiz

# Initialize tables
psql \
  -v ON_ERROR_STOP=1 \
  -f "$root/dev/init.sql"

node "$root/dev/insert_data.mjs"

# Start tmux
tmux_dev new-session -d \
  -s recipiz \
  -n dev \
  -c "$root/backend"

tmux_dev set-option -w -t recipiz:dev remain-on-exit on

tmux_dev respawn-pane -k \
  -t recipiz:dev.0 \
  "node --watch index.js"

tmux_dev split-window -h \
  -t recipiz:dev.0 \
  -c "$root/frontend" \
  "npm run dev -- --config ../dev/vite.config.mjs"

tmux_dev split-window -v \
  -t recipiz:dev.0 \
  "psql"

tmux_dev split-window -v \
  -t recipiz:dev.2 \
  "tail -F '$work/postgres.log'"

tmux_dev select-layout -t recipiz:dev tiled
tmux_dev select-pane -t recipiz:dev.0

echo
echo "Recipiz ready: $RECIPIZ_FRONTEND_URL"
echo

tmux_dev attach-session -t recipiz
