# Changelog

## 1.1.2 — 2026-12-18

- `pinboard`: it records a command name only after that registration succeeds; with both `/pin` and `/pinboard` refused, the band and the pane name no command.
## 1.1.1 — 2026-12-13

- B17: a direct fetch gets its deadline from `$.http.fetch`'s `timeoutMs`, which cancels the request; the advice to race a `$.clock.after` timer was wrong. The route was run inside a mod.

## 1.1.0 — 2026-12-13

- Docs and templates re-checked against Claude Code 2.1.340: closed issue states (#92533, #99395, VS Code drawing from extension 2.1.299), the guard-skipped events, `mock.session`, reserved plugin names, the `{ key }` form of `$.settings.read`, dead links, counts from `catalog/mods.tsv`; the templates' tests carry `isCollapsed` and `risky-hold`'s test answers `settings.read` with `{ value }`; `goal-pin`'s command is now `/pin-goal` because Claude Code ships its own `/goal` (the old name was refused); the `starter` guard also blocks `git push -f`; `scripts/api_index.py` fails with a message instead of overwriting `api-index.md` with empty tables.
- B17 now lists the routes to a decision model: `llm-ext classify` (default), `$.jev.ask` (jev mod), `$.decision.decide` (decision-model mod) and a direct System One fetch. The rule that a mod holds no endpoint or model name is dropped for the direct-fetch route; routes are still never switched at run time.
- Classifier and decision functions of a mod call `llm-ext classify` through `$.process.run` by default; another route is chosen when the mod is built (`SKILL.md` pipeline step 3, `references/blocks.md`, B17).
- For free services only, givememod tries `--profile free` first and, while `llm-ext` refuses it on `classify`, offers a classifier profile on a free decider.
- B17 states its admission rule (returns a distribution `confident()` can gate, distinct path, ran here). Removed: the `$.model.classify` exception (a bare label, no probabilities) and decision-model's keyless Claude fallback (one-hot). The direct fetch goes to OpenRouter's decisions endpoint. Added: named starting thresholds, Score read as a position, question design, batching, caching by request hash, retries on 429/529 only, a 12 s deadline, failures logged apart.
- B17's `$.jev.ask` and `$.decision.decide` routes were run end to end (jev 0.3.3, decision-model 0.1.1, an OpenRouter key, Claude Code 2.1.346) and checked against their source. Fixed: the snippet did not type-check, never passed the jev answer through `confident()`, and crashed on a skipped or missing decision-model answer; the advice to "check `$.jev`" cannot be written, since `claude plugin validate` refuses a presence test (use `try`/`catch`). Added: a mod on either route lists it under `dependencies` (it types `$.jev`/`$.decision`, and the mod does not load while that mod is off), both routes reject on failure, provider order, the pinned default `typesafe/jev-1.13`, the noul and score answer shapes, and an ambiguous sample that the starting bar turns into `'unknown'`.
- `risky-hold` type-checks on a build without the PowerShell tool (`tsc -p` failed on macOS); the Windows matcher is unchanged.
- `pinboard` registers `/pinboard` and says so when another mod already holds `/pin`; before, it failed silently and its band pointed at that mod's command.

## 1.0.1 — 2026-10-11

- Favorites go to a skills folder (`~/.claude/skills/<name>/`, or the project's `.claude/skills/` for one project), where Claude Code loads them as `<name>@skills-dir` with nothing to install, in the terminal and the desktop app; the local favorites marketplace is gone.
- `references/api-index.md`: every event (107 plus 33 classic), `$` method (81) and `next` field of Claude Code 2.1.293, one line each, built by `scripts/api_index.py` from the types file.
- The official docs are fetched in one go, all ten pages, the first time the skill runs.
- Gotchas: which copy of a same-named plugin loads, and why a mod kept in a skills folder may not.
- Sources: three more mod skills read (ngicks statusline and handle-events, the 2.1.273 snapshot of `plugin-authoring`).
- Templates, from a code review: `risky-hold` holds `rm -r -f`, `rm --recursive` and `TRUNCATE` without `TABLE`; `watch-command` runs the command through `cmd /c` on Windows (so `npm test` works) and answers `/watch 10` with the usage; `pinboard` writes atomically (parallel pins no longer overwrite each other) and keeps `/pin` when the tool name is taken; `starter` lets `--force-with-lease` through; `plan-progress` numbers a task with no id as the engine does. The `/clear` resets in `plan-progress` and `files-touched` are gone: `$.state` resets by itself.
- Catalogue: the verinoda link points where the repository moved. `docs/screenshots/`: desktop and terminal frames in three languages.

## 1.0.0 — 2026-10-11

First release.

- `/givememod`: reads the conversation, proposes a fitting mod in one line, builds it from a template in the session's mods folder, checks it with `claude plugin validate` and `claude plugin test`, tunes it on request. `/givememod <what>` builds what is described; on a long task the skill offers one mod by itself, once per conversation. Labels follow the language of the conversation.
- Favorites: kept mods go to `~/.claude/skills/<name>/` (or the project's `.claude/skills/`), where Claude Code loads them as `<name>@skills-dir` with no install; listed in `~/.claude/givememod/FAVORITES.md` and proposed first next time.
- 11 templates with tests: plan-progress, files-touched, context-gauge, turn-receipt, goal-pin, risky-hold, watch-command, reply-choices, pinboard, focus-timer, starter.
- References: picker, 29 building blocks, UI cookbook, gotchas with the official limits and the open issues that affect mods, testing, review and cost, sources.
- Landscape: 3,057 public mods decomposed into 17 jobs with mechanisms, best examples, unique ideas and open niches; the full catalogue as `catalog/mods.tsv`.
- Techniques and resources: 222 public mod repositories read file by file; the moves worth copying in 18 problem areas, and the glyphs, palettes, icons, sprites, sounds, data tables, helper files and tools worth reusing, each linked with its licence.
- `goal-pin` and `starter` restore their state on the next turn where the built-in guard skips `classic.*` hooks (Team, Enterprise, managed settings).
- Examples: Anthropic's sample mods (Apache-2.0) and community mods by hamzafer, sezaakgun and jarrodwatts (MIT).
