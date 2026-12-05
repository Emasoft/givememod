# Source

- Repo: https://github.com/hamzafer/claude-code-mods
- Path: mods/agent-radar
- Pinned SHA: 22f830d295087fbd678098b6d0c255ccd67895de (default-branch HEAD on 2026-12-05)
- Vendored: 2026-12-05
- License: MIT (LICENSE in this folder, identical to the repo-root LICENSE at that SHA)

Loadable on its own: `claude --plugin-dir <this folder>`.

## Files vendored (byte-identical to upstream at the SHA, except hooks/watch.ts)

- .claude-plugin/plugin.json
- hooks/hooks.json
- hooks/register.tsx
- hooks/bands.ts
- hooks/watch.ts (one local change, below)
- types/index.d.ts
- LICENSE

Not vendored (not needed at run time): tests/, tsconfig.json.

## Local modifications

1. hooks/watch.ts, the `ESCAPES` regex: the raw bidi control characters U+202A-U+202E and U+2066-U+2069 at the end of its last character class are written as JavaScript backslash-u escape sequences for the same code points. The regex matches the same characters; the source no longer carries raw bidi characters, which Trojan Source scanners flag.

The flat copy kept here before 2026-12-05 was an older snapshot of upstream with no local commits; it is replaced by the upstream file at the pinned SHA.
