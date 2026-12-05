# Source

- Repo: https://github.com/GGGODLIN/cc-mod-image-view (fork of https://github.com/jarrodwatts/claude-image-view; see NOTICE)
- Path: repository root, hooks/, types/ and .claude-plugin/plugin.json
- Pinned SHA: 33c416be1b9522779dc4a05b86dce7d42698cc14 (fork default-branch HEAD on 2026-12-05)
- Vendored: 2026-12-05
- License: MIT, Copyright (c) 2026 Jarrod Watts (LICENSE and NOTICE in this folder)

The folder was always the fork's version (plugin id cc-image-view; imports ./layout ./i18n ./sent exist only in the fork), not jarrodwatts/claude-image-view itself, which has no i18n.ts or sent.ts. The fork is the source for this folder.

Loadable on its own: `claude --plugin-dir <this folder>`.

## Files vendored (byte-identical to upstream at the SHA)

- .claude-plugin/plugin.json
- hooks/hooks.json
- hooks/register.tsx
- hooks/layout.ts
- hooks/i18n.ts
- hooks/sent.ts
- types/index.d.ts
- LICENSE, NOTICE

Not vendored (not needed at run time): tests/, screenshots/, README.md, README.zh-TW.md, tsconfig.json, .claude-plugin/marketplace.json, .gitignore.

## Local modifications

None applied. The earlier flat register.tsx was an older fork snapshot carrying a local fix in sentImage (`const n = Number.isSafeInteger(Number(message.ids[index])) && ... ? Number(...) : 0`). Upstream at the pinned SHA already guards the same value earlier and stricter: hooks/register.tsx:376-377 returns null unless `Number.isSafeInteger(n) && n > 0`, before n reaches cachedFile, asPng or writeBytes, and hooks/sent.ts also validates the paste ids. The local line is therefore superseded and was not re-applied.
