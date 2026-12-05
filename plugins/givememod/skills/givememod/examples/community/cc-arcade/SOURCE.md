# Source

- Repo: https://github.com/sezaakgun/cc-arcade
- Path: repository root, hooks/ and .claude-plugin/plugin.json
- Pinned SHA: f9b21fedb3b5e4b7e02bc569783acf508958ab16 (default-branch HEAD on 2026-12-05)
- Vendored: 2026-12-05
- License: MIT (LICENSE in this folder)

Loadable on its own: `claude --plugin-dir <this folder>`. Needs CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1 (see hooks/hooks.json).

## Files vendored (byte-identical to upstream at the SHA)

- .claude-plugin/plugin.json
- hooks/hooks.json
- hooks/register.tsx
- hooks/boards/{common,doom,flappy,invaders,minesweeper,pet,pong,snake,tetris,twenty48,typing}.tsx
- hooks/games/{auto,best,doom,flappy,invaders,mines,pet,pong,snake,tetris,twenty48,typing}.ts

Not vendored (not needed at run time): tests/, docs/ (gifs, screenshots), README.md, tsconfig.json, .github/, .claude/, .claude-plugin/marketplace.json.

## Local modifications

None. The flat register.tsx, common.tsx and snake.tsx kept here before 2026-12-05 were an older snapshot (register.tsx differed from upstream: `await $.clock.now()`, finite-score check, bodyColumns/maxRows sizing); all replaced by the upstream files at the pinned SHA.
