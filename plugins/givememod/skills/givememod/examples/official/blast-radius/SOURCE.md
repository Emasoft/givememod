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

1. bypassPermissions: lines 27-45 learn `permission_mode` from classic.UserPromptSubmit, classic.PostToolUse and classic.SessionStart; lines 47-50 let the call through when the mode is bypassPermissions; lines 147-155 define isBypass (live mode, else settings permissions.defaultMode).
2. force-push refspec: lines 459-463 refuse a source, branch or remote starting with "-" so it never reaches git as an option.
