# Local development

Run nix develop from the repository root, then open http://127.0.0.1:5173 (not localhost). The shell installs dependencies, creates a private temporary PostgreSQL instance, seeds recipes, starts the mock broker and launches the backend and Vite in tmux.

Use the normal Recipiz login/logout/register UI. The mock portal accepts admin, raph or raph2 with password dev-password. Admin has the admins group; the other accounts have recipiz. Seed recipes belong to raph. New signups get a fresh UUID and the recipiz group. Logout clears only the mock session. Guests can read recipes, writes require authentication.

Everything is local and ephemeral; exiting tmux stops the stack and removes the temporary database. Existing .postgres and system PostgreSQL are untouched. The Vite development plugin is not loaded by vite build; production Fastify has no authentication bypass. Do not expose the dev server externally.

The backend now accepts an explicit http:// origin as well as the existing production hostname (which defaults to HTTPS). This is ordinary origin configuration, not a bypass of the same-origin check.
