# Examples

Real mods to read, borrow from and run. Each folder is a complete mod vendored from its source at the pinned SHA in its `SOURCE.md` (repo, path, files vendored, local modifications), and loads as a plugin with `claude --plugin-dir <folder>`. Third-party code was audited before it entered the repo; read a mod before you run it.

## Official samples (Anthropic, Apache-2.0)

From [anthropics/claude-code-playground › claude-code/mods](https://github.com/anthropics/claude-code-playground/tree/main/claude-code/mods), vendored whole. Each `.mjs` keeps its license header; each folder has its README, `LICENSE` and `SOURCE.md`.

| Folder | What it teaches |
|---|---|
| `official/token-weather/` (`hooks/token-weather.mjs`) | a band built from `$.session.usage()` after each main-loop turn, a block-character sparkline, width-aware layout. Note: it reads `e.hasSurvey` / `e.bodyColumns`; the props live under `e.props` |
| `official/blast-radius/` (`hooks/blast-radius.mjs`) | holding a risky Bash call inside `tool.call`: measure what it would change, open a pane with Proceed/Cancel, poll inside a `$` call, `next.signal.aborted`, a 10-minute cap, fall back to the band when the pane cannot be placed, one hold at a time. Two local fixes (bypassPermissions skip, refusal of a refspec starting with `-`) are listed in its `SOURCE.md` |
| `official/replay-theater/` (`hooks/replay-theater.mjs`) | recording a turn's file edits and stepping through the diffs in a pane |

Built-in mods with tests, the best reference for structure: [anthropics/claude-code › mods](https://github.com/anthropics/claude-code/tree/main/mods) (`diff`, `agents-md`, `sec-default`, `telemetry`).

## Community (MIT, license file in each folder)

| Folder | Source | What it teaches |
|---|---|---|
| `community/hamzafer-context-bar/` | [hamzafer/claude-code-mods › context-bar](https://github.com/hamzafer/claude-code-mods/tree/main/mods/context-bar) | stacked context bar by `/context` category, atoms that survive reloads, `/command` toggle kept in `$.store`, `session.compact` refresh |
| `community/hamzafer-agent-radar/` | [hamzafer/claude-code-mods › agent-radar](https://github.com/hamzafer/claude-code-mods/tree/main/mods/agent-radar) | one band line per running subagent from `agent.spawn` + `tool.call` with `agentId`, finished agents linger 30 s, a `/radar` pane |
| `community/hamzafer-glance/` | [hamzafer/claude-code-mods › glance](https://github.com/hamzafer/claude-code-mods/tree/main/mods/glance) | one line of "what needs you" from MCP tools (`$.mcp.call`) on a 5-minute poll with a 1-minute countdown tick that costs no fetch |
| `community/hamzafer-cache-clock/` | [hamzafer/claude-code-mods › cache-clock](https://github.com/hamzafer/claude-code-mods/tree/main/mods/cache-clock) | working around "plugins cannot register a status line": a setup command that wraps the person's own statusLine script |
| `community/cc-arcade/` | [sezaakgun/cc-arcade](https://github.com/sezaakgun/cc-arcade) | games as `Client` surface modules (`hooks/boards/*.tsx`) with their own frame clock and keys, `ui.message` back to the hooks module, pause on `turn.complete`, a pet fed by tool calls, best scores in `$.store`; pure game logic in separate testable modules |
| `community/image-view/` | [GGGODLIN/cc-mod-image-view](https://github.com/GGGODLIN/cc-mod-image-view) (the fork vendored here; original [jarrodwatts/claude-image-view](https://github.com/jarrodwatts/claude-image-view)) | thumbnails of pasted images above the prompt: pasting raises no `prompt.edit`, so the draft is polled every 200 ms; `Image` with kitty graphics, `UserMessage` restyling |

More of the best, by job, with links: `../references/landscape.md`. Reusable assets and helper kits harvested from public mods: `../references/resources.md`.
