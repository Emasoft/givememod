# Source

- Repo: https://github.com/anthropics/claude-code-playground
- Path: claude-code/mods/blast-radius
- Pinned SHA: 569c5283d9a0a7ee7938df85bb32e4f48cbb8c86 (default-branch HEAD on 2026-12-05)
- Vendored: 2026-12-05
- License: Apache-2.0 (LICENSE in this folder; the file also keeps its header)

Loadable on its own: `claude --plugin-dir <this folder>`.

## Files vendored

- .claude-plugin/plugin.json (identical to upstream)
- hooks/hooks.json (identical to upstream)
- hooks/blast-radius.mjs (upstream plus the local modifications below)
- README.md (identical to upstream)

Not vendored: .gitignore, screenshots/.

## Local modifications (hooks/blast-radius.mjs)

1. bypassPermissions: inside `register`, `permissionMode` is learned from `permission_mode` on classic.UserPromptSubmit, classic.PostToolUse and classic.SessionStart. The Bash `tool.call` handler lets a risky call run without holding or measuring it when `isBypass($, permissionMode)` is true. The check runs after `classify`, so the settings fallback in `isBypass` (permissions.defaultMode) is read only for commands classified as risky. `isBypass` is defined after `register`.
2. force-push refspec: `measurePush` refuses a source, branch or remote starting with "-" so it never reaches git as an option.

Unchanged from upstream, by design: outside bypassPermissions mode, `measure` runs before the hold is answered. It runs `git status`, `git diff`, `git log`, `git clean -n` and the project's own migration listers (`python3 manage.py showmigrations`, `alembic history`, `bin/rails db:migrate:status`, `npx --no-install prisma migrate status`), which execute project code in the command's directory.
