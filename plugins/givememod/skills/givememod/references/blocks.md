# Building blocks

Every block is a piece a mod is assembled from: when to use it, the code, the traps. The code comes from the official docs (2.1.29x), the official samples and this skill's templates (each validated and tested on 2.1.292). The exact field names of your build live in its types file: grep it before you trust a shape here.

Imports used below: `import { atom, read, update } from 'claude-code'` and `import type { EngineInterface, Register } from 'claude-code'`.

---

## B1. Module skeleton and lifecycle

```tsx
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const loaded = atom({ plugin: 'my-mod', key: 'loaded' } as const, false)

async function load($: EngineInterface) {  // top level of the file: the only place $ may be passed to
  /* restore from $.store */
  await update($, loaded, () => true)
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)                // let the session start as usual
    await load($)                          // restore from $.store
    // timers go here: $.clock.every(...)
    await $.command.register({ name: 'my-cmd', description: '…', immediate: true }).catch(() => {}) // register last
    return r
  })
  on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, async ($, e, next) => {
    await load($)                          // $.state was reset and session.start does not fire again
    return next(e)
  })
  on('turn.start', async ($, e, next) => {
    if ((await read($, loaded)) !== true) await load($)   // where the built-in guard skips classic.* hooks
    return next(e)
  })
  on('session.end', async ($, e, next) => next(e)) // all session.end hooks together get about 1.5 s
}
```

- `session.start` fires at startup **and on every module reload**. Claude Code waits for it before the first prompt: no long awaits there.
- Where the built-in guard loads (Team or Enterprise sign-in, managed settings) an installed mod's `classic.*` hooks never run: `load` sets a `loaded` atom, and `turn.start` restores when it is missing. Templates `goal-pin` and `starter` do this.
- `options` holds the plugin's `userConfig` values; each non-secret field also becomes a `/config` row.

## B2. A `/command` that answers at once, with no model turn

```js
await $.command.register({ name: 'standup', description: 'Summary', argumentHint: '[days]', immediate: true })
on('command.run', { command: 'standup' }, async ($, e) => ({ text: 'Last ' + (e.args || '1') + ' day(s): …' }))
```

- `{ text }` prints in the transcript after the plugin's name and the model reads it. `{}` prints nothing (a command that only opens a pane).
- `immediate: true` lets it run while Claude works. A taken name throws, and the rest of the hook does not run: register last or catch.
- Run another command from code with `$.command.run({ command: 'compact', args: '' })`, not `$.prompt.submit`.

## B3. Band above the prompt (`AbovePrompt`)

```tsx
on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
  const v = await read($, value)                         // subscribes: a write redraws this band
  if (e.props.hasSurvey || v === null) return next(e)    // nothing to say: step aside
  const { Box, Text } = $.ui.resolve(e)
  const below = await next(e)                            // the bands of the mods after yours
  return (
    <Box flexDirection="column">
      <Text dimColor wrap="truncate-end">{`… ${v} …`}</Text>
      {below}
    </Box>
  )
})
```

- Width: `e.props.bodyColumns`. Height: up to `e.props.maxRows` (at most half the terminal), taller scrolls. `e.props.isWorking` says a turn is running (show-while-working bands).
- A bare digit typed into an empty prompt presses a band Button with that hotkey; letter hotkeys work only after the band has focus (click or Ctrl+X Tab). Use letters for anything costly.
- The person can collapse the band (`[-]`, Ctrl+X Ctrl+A); its Buttons unmount with it.
- Keep it to 1–3 rows and draw nothing when there is nothing to say.

## B4. Pane opened by a command

```tsx
const PANE = 'my-pane'
on('command.run', { command: 'my-pane' }, async $ => {
  const o = await $.ui.open({ id: PANE, title: 'Mine', focus: true, closeOnEscape: true })
  return o.isPlaced ? {} : { text: 'The pane waits for a wider terminal: ' + o.reason }
})
on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
  const { Box, Text } = $.ui.resolve(e)
  const rows = e.props.scroll.bodyRows, cols = e.props.bodyColumns
  return <Box flexDirection="column"><Text bold>Title</Text></Box>
})
```

- Opened by something the person did, a pane is placed at any width. Opened unasked (timer, `turn.start`), it needs 144 columns (110 once the person has opened it). On `isPlaced: false` fall back to the band (blast-radius does), a toast or the command text.
- `$.ui.close({ id })`; `$.ui.panes()` returns only your panes: `{ id, title, isShown, isFocused, isPlaced }`. A hidden tab does not render, so its Buttons and hotkeys are gone.
- Opening an open id only changes its title and does not bring it forward: close, then open.
- `holdToasts: true` only for a dialog the person answers and leaves.
- Tab titles are cut at about 12 columns: keep `title` to 10.

## B5. Tabs and buttons in a pane

```js
const tabButton = (name, label, hotkey) => Button({ key: 'tab-' + name, label, hotkey, plain: true,
  variant: tab === name ? 'primary' : 'secondary', onPress: () => update($, tabAtom, () => name) })
```

- Every control needs a stable, unique `key`: tests press by it.
- `plain: true` draws `1: One` in the terminal; bracketed buttons hide the hotkey, so name it in the label.
- `role: 'dismiss'` marks the close button (the desktop draws its native ✕).

## B6. Input and a list of rows

```js
Input({ key: 'new', label: 'Note', placeholder: 'Enter to add', value: '', submitLabel: 'add', autoFocus: true,
  onSubmit: async v => { if (v.trim()) await update($, notes, l => [...l, v.trim()].slice(-200)) } })
...notes.map((n, i) => Box({ flexDirection: 'row', columnGap: 1, children: [
  Button({ key: 'del-' + i, label: 'x', plain: true, onPress: () => update($, notes, l => l.filter((_, j) => j !== i)) }),
  Text({ children: [n] }) ] }))
```

- `value: ''` clears the field after a submit. While an `Input` has focus every printable key goes into it.
- Mobile has no `Input`/`Select`: check `'Input' in elements`.

## B7. React to the end of a turn (`turn.complete`)

```js
on('turn.complete', async ($, e, next) => {
  const r = await next(e)
  if (e.agentId !== undefined || e.isAborted) return r   // main loop only
  // e.answer, e.durationMs, e.usage, e.reason ('answer' | 'aborted' | 'refusal' | 'error')
  void refresh($).catch(() => {})                        // work after, without holding the turn
  return r                                               // or { ...r, text: 'a line under the answer' }
})
```

- Returning `{ text }` draws a line under the answer (template `turn-receipt`).
- `turn.start` has no `agentId`; it fires for the main loop.

## B8. Watch each model request (`turn.step`, an async generator)

```js
on('turn.step', async function* ($, e, next) {
  const result = yield* next(e)                           // the response streams as usual
  if (e.agentId === undefined && result.usage) { /* cache_read_input_tokens, … */ }
  return result
})
```

- `e.effort` (`low`…`max` or a number) is visible only here, once per request.
- Rewrite the model with `yield* next({ ...e, model })` at `e.index === 0` and keep it for the task: switching per request burns the prompt cache.

## B9. Guard a tool call (before it runs)

```js
on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
  if (/\bgit\s+push\b.*--force(?!-with-lease)\b/.test(String(e.command)))
    return { deny: 'Force pushes are blocked here. Push a new branch.' }   // the model reads it: write an instruction
  return next(e)
}).catch(($, e, next) => (next.called ? next(e) : { deny: 'The guard failed, so the command was not run.' }))
```

- Matcher: a string, an array (`['Edit', 'Write']`) or a regex (`/^mcp__github__/`).
- Paths: allow-list on `(await $.fs.stat(p, { resolve: true }))?.realPath` under a root resolved the same way; string matching is defeated by `..` and symlinks.
- A regex over Bash text cannot see variables or files a script writes: it is a reminder, not a security boundary.
- Any `tool.call` hook on `Bash` (a matcherless one too) breaks Bash inside `Agent(isolation: "worktree")` subagents ([#92533](https://github.com/anthropics/claude-code/issues/92533), closed 2026-11-15, reported fixed in 2.1.288 (not re-tested here)); on 2.1.287 and older, say so when proposing a Bash guard to someone who uses worktree subagents.
- On Windows match `['Bash', 'PowerShell']`. A types file without the PowerShell tool fails `tsc` on that name: write `'PowerShell' as 'Bash'`.
- Template: `risky-hold`, `starter`.

## B10. Hold a call until the person decides

```js
let permissionMode  // inside register()
const isBypass = async $ => permissionMode !== undefined ? permissionMode === 'bypassPermissions' : (await $.settings.read({ key: 'permissions' }).catch(() => undefined))?.defaultMode === 'bypassPermissions'  // live mode wins; settings defaultMode only before the first classic input
on('classic.UserPromptSubmit', ($, e, next) => { permissionMode = e.permission_mode ?? permissionMode; return next(e) })  // same on classic.PostToolUse and classic.SessionStart
on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
  if (await isBypass($)) return next(e)  // bypass means no prompts, no holds, no denies
  if (!RISKY.test(e.command)) return next(e)
  let answer = 'Refuse'
  try { answer = await $.ui.ask(`Run this? ${e.command}`, ['Refuse', 'Run it']) } catch {}  // dismissed, or -p
  return answer === 'Run it' ? next(e) : { deny: 'The user refused. Ask before trying another way.' }
}).catch(($, e, next) => (next.called ? next(e) : { deny: 'The guard failed.' }))
```

- `$.ui.ask` is an `AskUserQuestion` tool call underneath: the question should end with `?`, 2–4 labels, the safe one first. In tests, answer it through `tool.call` (see testing.md).
- Every guard that asks or holds skips itself in `bypassPermissions` mode: bypass means no prompts. No `$` getter exposes the mode; learn it from `permission_mode` on `classic.UserPromptSubmit`, `classic.PostToolUse` and `classic.SessionStart`; that live value wins. Before the first of those the mode is unknown, so `isBypass` falls back to `permissions.defaultMode` read with `$.settings.read({ key: 'permissions' })` (a `--dangerously-skip-permissions` launch flag or a Shift+Tab switch is not seen until the next classic input); if that is not bypass either, the guard acts as in default mode. After a mid-turn switch away from bypass the live value stays stale until the next input. Keep `permissionMode` inside `register`, not at module level. Where `classic.*` hooks never run (Team/Enterprise sign-in, managed settings) only the settings fallback applies.
- Keep waiting inside a `$` call (`$.ui.ask`, a short `$.process.run(['sleep','0.25'])`): that time is free; your own promise counts against the 10 s budget, and a timed-out hook is skipped so the command would run.
- Pane version with Proceed/Cancel and a band fallback: `examples/official/blast-radius/hooks/blast-radius.mjs` (watches `next.signal.aborted`, caps the wait, one hold at a time).

## B11. Decide the permission (`tool.check`)

```js
on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
  const decided = await next(e)                     // allow | ask | deny from rules and settings hooks
  if (!e.input.command.includes('git push')) return decided
  const b = await $.process.run(['git', 'branch', '--show-current'])
  return b.stdout.trim() === 'main' ? { decision: 'deny', reason: 'No pushes from main' } : decided
})
```

- A refusal after `next` holds here, unlike `tool.call`. **Do not return `allow`** unless asked: it skips permission prompts and the person's settings guards.

## B12. Rewrite or add to a prompt

```js
on('prompt.submit', async ($, e, next) => {
  if (!/\bPR\b|pull request/i.test(e.text)) return next(e)
  const g = await $.process.run(['git', 'branch', '--show-current'])
  if (g.exitCode !== 0) return next(e)
  return next({ ...e, context: [...(e.context ?? []), 'Current branch: ' + g.stdout.trim()] })  // only the model reads it
})
// rewrite: next({ ...e, text }); stop: { drop: 'reason for the person' } (before next only)
```

- Text that changes between requests in `prompt.section`, `prompt.compose`, `prompt.context` or `tool.describe` breaks the prompt cache. Add through `context` or `$.session.append`.
- Where the built-in guard loads, an installed mod's `prompt.section`, `prompt.context` and `prompt.compose` hooks are skipped: `prompt.submit` context and tool-result context reach the model everywhere (B27).
- Put `context` on the event you pass to `next`; settings `UserPromptSubmit` hooks run inside `next`, and context added after it arrives too late *(reported, 2.1.283)*.

## B13. Timer, status, toast, log

```js
on('session.start', async ($, e, next) => {
  $.clock.every(60_000, async () => {
    try { const s = await $.process.run(['gh', 'pr', 'checks', '--json', 'state']); $.ui.status('checks: ' + sum(s.stdout)) }
    catch {}
  })
  return next(e)
})
```

- `$.ui.status(text)`: one pinned line under the prompt (`⚠ mod:`), `undefined` clears it. `$.ui.toast(text, { timeoutMs })`: 4 s by default. `$.ui.log(text)`: a dim transcript line the model does not read; `{ to: 'debug' }` writes to the debug log.
- `$.clock.every(ms, fn)` / `$.clock.after(ms, fn)` return a cancellable timer; reloads drop timers. `await $.clock.now()` is a Promise.
- Toasts: dedupe and fold bursts; a newer toast of your mod replaces its older one.
- Template: `watch-command`, `focus-timer`.

## B14. State: variable, `$.state`, `$.store`

```ts
// types/index.d.ts
declare module 'claude-code' { interface PluginState { 'my-mod': { count: number; isHidden: boolean } } }
// register.tsx
const count = atom({ plugin: 'my-mod', key: 'count' } as const, 0)
const n = await read($, count)                                    // in render: subscribes
onPress: async () => {                                            // writes come from handlers
  const saved = Number((await $.store.get('count')) ?? 0)         // re-read the store right before writing
  await $.store.set('count', saved + 1)
  await update($, count, () => saved + 1)
}
```

| Where | Lasts until | Use for |
|---|---|---|
| module variable | the next reload (every save during development) | private, recomputable data (a frame index) |
| `$.state` | session end, `/clear`, `/resume`, `/branch` | anything a drawing reads; survives reloads |
| `$.store` | deleted, or `cleanupPeriodDays` without use | settings, history; 4 MiB of JSON per plugin, shared by sessions |

- Write only on change; cap lists (`.slice(-N)`); `$.store.set` rejects past 4 MiB, so catch it.
- Another plugin's value can be read (`$.state.get({ plugin: 'other', key })`) but not written; change it by hooking `on('state.set', { plugin, key }, …)`.
- `plugin` and `key` are string literals; every key is declared in the contract named by `plugin.json` → `"types"`.

## B15. Redraw what Claude Code already draws

```tsx
on('ui.render', { component: 'Spinner' }, ($, e, next) => next({ ...e, props: { ...e.props, suffix: ' · tools: ' + n + '…' } }))  // change a detail
on('ui.render', { component: 'ToolResult' }, async ($, e, next) => (e.props.tool === 'Read' ? myTree($, e) : next(e)))           // replace
on('ui.render', { component: 'PromptHint' }, ($, e, next) =>                                                                       // add a tail
  next({ ...e, props: { ...e.props, tail: [e.props.tail, 'ctrl+g: my pane'].filter(Boolean).join(' · ') } }))
on('ui.render', { component: 'SessionMode' }, ($, e, next) =>                                                                      // footer label
  next({ ...e, props: { ...e.props, modes: [...e.props.modes, 'review mode'] } }))
```

- Sites: `UserMessage`, `AssistantMessage`, `ToolUse`, `ToolResult`, `ToolGroup`, `CommandOutput`, `AskUserQuestion`, `Spinner`, `ToolProgress`, `TurnDuration`, `InfoNotice`, `SessionMode`, `PromptHint`, `Pane`, `AbovePrompt`. The permission dialog is not a site; `$.ui.notice(tool_use_id, text)` adds a line under it.
- `next(e)` returns an opaque `{ type: 'engine', ref }`: place it in your `Box`, never walk it. In `AskUserQuestion` the ref must appear exactly once.
- For `UserMessage` with `e.props.isExpanded` (Ctrl+O) return `next(e)`. A rewritten `text` changes only the display.

## B16. A tool for the model

```js
on('session.start', async ($, e, next) => {
  await $.tool.register({ name: 'ticket', description: 'Look up a ticket by id',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, isDeferred: false })
  return next(e)
})
on('tool.call', { tool: 'mcp__my-mod__ticket' }, async ($, e) => {
  const r = await $.http.fetch('https://tickets.example.com/api/' + encodeURIComponent(e.id))
  return { result: r.ok ? r.text : 'Lookup failed: ' + r.status }
})
```

- Full name `mcp__<plugin>__<name>`. Register in `session.start` (awaited): a tool list that changes mid-session costs a cache rewrite. `isDeferred: false` (2.1.293+) lists it upfront instead of behind ToolSearch.
- Template: `pinboard` (Claude pins decisions through its own tool).

## B17. Call a model: `complete`, `fork` or a decision model

```js
const r = await $.model.complete({ model: 'haiku', system: 'Summarize in one line.',
  prompt: [{ text: RULES, cache: true }, { text: e.args }], maxTokens: 60, timeoutMs: 15000 })
const line = r.isAnswered ? r.text.trim() : ''              // API failures do not reject: read isAnswered / reason
const f = await $.model.fork({ prompt: 'What is left to do? One line.' })   // the whole conversation, from cache
```

- `complete` writes text from a piece of text you hold; `fork` answers about this conversation, right after a turn while the cache is warm. `nothing-to-fork` has no `usage`. A label, a yes/no, a ranking or another decision about text you hold goes to a decision model (below).
- It bills the person's plan or key. Gate it: main loop only, `reason === 'answer'`, the turn changed something, and an off switch in `$.store`.
- Through Bedrock, Vertex or a gateway put the static text at the start of `prompt`, not in `system`.

### Classify or decide: pick one route when the mod is built

A route is listed here only if it returns a probability distribution that `confident()` (below) can gate and is a distinct access path, not another wrapper around a listed one, and ran end to end on this machine.

A label, a yes/no, a ranking or another decision about text goes to a decision ("System One") model through one of these routes. Pick the route when the mod is built, from what the person has; `llm-ext` is the default. Never switch routes at run time. Every route keeps one contract: return the answer only when the model is confident, else `'unknown'`, and toast once per load when the route fails. A Score answer is a position, not a label: the mod sets its own bar for it. No key value in the mod's source, and a key goes only to the URL of the provider that issued it.

| Route | Needs | Cost | Text goes to | When missing |
|---|---|---|---|---|
| `llm-ext classify` (default, below) | the llm-externalizer plugin | the person's classifier profile; `free-decider` tested at $0 | the profile's service, or the local decider | `$.process.run` rejects |
| `$.jev.ask` | the jev mod enabled and one provider key (`JEV_PROVIDER` picks) | paid per input token | that gateway | the call throws (`$.jev` is undefined) |
| `$.decision.decide` | the decision-model mod enabled and a key (its `apiKey` option, `OPENROUTER_API_KEY` or `TYPESAFE_API_KEY`) | Jev, paid | its `endpoint` | the call throws (`$.decision` is undefined) |
| `$.http.fetch` to OpenRouter's decisions endpoint | `OPENROUTER_API_KEY`, read with a literal `$.env.get('OPENROUTER_API_KEY')` | paid; $0.000014 to $0.000018 per short call (three synthetic calls tried) | OpenRouter, served by TypeSafe | the mod fails closed |

`$.jev.ask` and `$.decision.decide` ran here on 2026-12-13 (Claude Code 2.1.346, jev 0.3.3, decision-model 0.1.1, an OpenRouter key, scratch mods under `claude -p --plugin-dir`). Both returned a choice answer with `probabilities`. They do not reach the same model: `$.jev.ask` went through OpenRouter to `typesafe/jev-1.13-20260917` (its pinned default), `$.decision.decide` to `typesafe/jev-1.14-20261014` (`~typesafe/jev-latest`). An empty text came back `other` on both. An unclear one (`build finished, see log`) came back `success` on both, in two runs at 0.89 and 0.9 through `$.jev.ask` and 0.97 and 0.98 through `$.decision.decide`, all over the starting bar: set the bar from your own labeled cases. The other providers, the `typesafe` endpoint and the keyless Claude fallback were not run.

```ts
const PROFILE = ''   // '' = the person's own classifier profile
let warned = false

async function decide($: EngineInterface, text: string, labels: Record<string, string>) {
  let why = ''
  try {
    const r = await $.process.run(['llm-ext', 'classify', 'label', '--json', '--quiet', '--command_timeout', '20',
      ...(PROFILE ? ['--profile', PROFILE] : [])], {
      stdin: JSON.stringify({ items: [{ id: 'x', text }],
        classes: Object.entries(labels).map(([id, description]) => ({ id, description })) }),
      timeoutMs: 60000 })
    if (r.exitCode === 0) {
      const row = JSON.parse(r.stdout).decision.rows[0]
      return row?.auto ? String(row.label) : 'unknown'   // auto: confident and clear of the runner-up
    }
    why = r.stderr.split('\n').find(line => line.startsWith('llm-ext:')) ?? `llm-ext: exit ${r.exitCode}`
  } catch (err) { why = `llm-ext: ${err}` }              // not installed, killed or unreadable
  if (!warned) { warned = true; $.ui.toast(why) }        // once per load: a mod that never decides must say so
  return 'unknown'                                       // a failure: log it apart from a low-confidence 'unknown' (e.g. $.ui.log)
}
// await decide($, text, { failure: 'something broke', success: 'all fine' })
```

- Other decisions: `filter` (yes/no; `{ question, items }` on stdin, then `decision.rows[].p`), `rank`, `find`, `compare`, `screen` (prompt injection), `verify`; `llm-ext classify --help`. A call took about 3 s: unless a guard needs the answer first, run it after the turn (B28). Cache by a hash of the whole request (profile, text, labels), never by the text alone, and cache only complete answers.
- `'unknown'` must be safe: a guard asks (or, in bypassPermissions mode, lets the call through), a display shows nothing. Never switch to another route at run time.
- Profile: leave it out unless the person names one, and pass the one they name as written. Never switch to a paid profile silently. The profile names the model; when its service fails, `llm-ext` answers from the local decider where one is running.
- Free services only: first send one real question, `printf 'npm test failed' | llm-ext classify label - --labels "failure,success" --json --profile free --command_timeout 20`; if it exits 0 and puts a label in `decision.rows[0].label`, set `PROFILE = 'free'`. In 14.7.18 it is refused ("accepted profile types: classifier", [#36](https://github.com/Emasoft/llm-externalizer-plugin/issues/36)); only then, with the person's yes (in bypassPermissions mode: proceed and report), add this classifier profile under `profiles:` in `~/.llm-externalizer/settings.yaml` and set `PROFILE = 'free-decider'`:
  ```yaml
  free-decider:
    profile-type: classifier
    api: openrouter-remote
    model: perplexity/pplx-decider-v1.3:free
    api_key: $OPENROUTER_API_KEY
  ```
  Tested on one short text: 3 calls, the right label each time, $0. Its rate limits and what the free service keeps of the text were not checked: say so in the mod's README.
- Nothing leaves the machine: `--profile local-decision` (Apple silicon, its server running). In two tries here it gave no answer in 60 s or 120 s, cause unknown: try it before relying on it, and raise both timeouts.
- Every other profile sends the text to an outside service, and the default one can cost money: never pass secrets, and say so in the mod's README. Label one item per call until [packed items are fixed](https://github.com/Emasoft/llm-externalizer-plugin/issues/34).
- Before building, run `llm-ext classify ping`; if `llm-ext` is missing, say that the mod needs the llm-externalizer plugin. The mod runs with Claude Code's own environment: started from the Dock it may lack `llm-ext`, `node` or the API key although the ping passed, and the toast then says which.

### The other routes

```ts
const QUESTION = { kind: { type: 'choice' as const, instructions: 'What does `text` report?',
  criteria: { failure: 'something broke', success: 'all fine', other: 'neither' } } }

// Starting values: set them from labeled cases of your own; no threshold is best everywhere.
const CHOICE_MIN = 0.85, CHOICE_MARGIN = 0.5, NOUL_YES = 0.9, NOUL_NO = 0.1
type Answer = { noul: number } | { score: number } | { choice: string; probabilities: Record<string, number> }
function confident(a: Answer | undefined) {   // raw System One answers may lack `type`; a skipped question is undefined
  if (!a) return 'unknown'
  if ('noul' in a) return a.noul >= NOUL_YES ? 'yes' : a.noul <= NOUL_NO ? 'no' : 'unknown'
  if ('score' in a) return a.score   // a probability-weighted position over the levels, not gated here: the caller sets its own bar
  const [top = 0, next = 0] = Object.values(a.probabilities).sort((x, y) => y - x)
  return top >= CHOICE_MIN && top - next >= CHOICE_MARGIN ? a.choice : 'unknown'
}

const { answers } = await $.jev.ask({ state: { text }, questions: QUESTION })          // jev mod: rejects on failure
const viaJev = confident(answers.kind)
const r = await $.decision.decide({ purpose: 'label a status line', state: { text }, questions: QUESTION })  // decision-model mod: rejects on failure
// `backend` is 'system-one', 'claude' or 'none': only a 'system-one' result is calibrated; the keyless Claude fallback is one-hot.
const viaDecision = r.backend === 'system-one' ? confident(r.answers?.kind) : 'unknown'
```

> Question design (after the jevify skill's question-design guide). Instructions: a question naming a backticked state path, as above.
> Choice: mutually exclusive outcomes plus `other`. Noul: a positive, explicit condition (near 1 means yes).
> Score: 2 to 10 levels, each a concrete situation that stands alone.
> Numbers, counts and dates: compute them in code and pass the result as state.

- A Choice always ranks some label first, even when none fits: add a Noul ("does any label fit `text`?") when 'none' matters. Before the bar, sum the probabilities of labels that lead to the same action.
- Read `probabilities`, not `confidence`: the jev mod's types say `confidence` may be absent. A noul answer is its probability.
- `$.jev.ask` throws when no question is given, when no provider key is set, when the gateway answers with an error, or when a question is left unanswered: wrap it like the `llm-ext` call. Keys it reads: `TYPESAFE_API_KEY`, `OPENROUTER_API_KEY`, `AI_GATEWAY_API_KEY`, `CLOUDFLARE_API_TOKEN` with `CLOUDFLARE_ACCOUNT_ID`, `LITELLM_PROXY_BASE_URL` with `LITELLM_API_KEY`, or `JEV_ENDPOINT` with `JEV_API_KEY`. With several set it takes the first in that order (`JEV_PROVIDER` overrides), and the mod's own options win over the environment. Its OpenRouter default model is the pinned `typesafe/jev-1.13`; `JEV_MODEL` or `request.model` overrides it. In its types a noul question's `criteria`, when given, needs both `true` and `false`. `$.jev` cannot be tested before the call: `claude plugin validate` refuses `if (!$.jev)`, `$.jev?.ask` and `'jev' in $` (2.1.346), so `try`/`catch` is the check. Say in the README that the mod needs the jev mod.
- `$.decision.decide({ questions: {} })` returns `{ backend: 'none' }` without a call: a cheap check, itself inside `try`/`catch`. It rejects on a non-2xx answer, on `backend: system-one` with no key, and when the Claude fallback gives no usable answer: wrap it like the `llm-ext` call. It returns the endpoint's body unchecked, so `answers` or `answers.<id>` may be undefined. It sends its key as `Bearer` to its `endpoint`, taking it from its `apiKey` option, else `OPENROUTER_API_KEY`, else `TYPESAFE_API_KEY`: a person with only an OpenRouter key must keep `endpoint: openrouter`, or that key goes to another provider. Its keyless Claude fallback is not offered (read from its code, not run): with `backend: auto` (the default) and a key set it takes the key route; with no key it asks a small Claude model and returns one-hot probabilities that pass any bar. So a mod on this route requires a key, says so in its README, and treats a result whose `backend` is `'claude'` as `'unknown'`. The person can set the mod's `backend` option to `system-one`: a missing key then rejects instead of falling back to Claude.
- A mod on `$.jev.ask` or `$.decision.decide` lists `"jev"` or `"decision-model"` under `dependencies` in `plugin.json`. The types file header says the engine then lays that mod's contract beside yours; without it `tsc -p` does not know `$.jev` or `$.decision`. With the dependency listed and that mod turned off, your mod does not load at all (tried for each of the two with `--plugin-dir`, 2.1.346), so its toast never fires: say in its README which mod it needs.
- Direct fetch, run here on 2026-12-09 and 2026-12-12 (three calls): POST `https://openrouter.ai/api/alpha/decisions` with `Authorization: Bearer <key>` (key `OPENROUTER_API_KEY`), body `{ model: '~typesafe/jev-latest', state, questions }`. HTTP 200 in 0.24 to 0.34 s, about $0.000014 to $0.000018 per call; the served model came back as `typesafe/jev-1.14-20261014`. A choice answer is `{ type, choice, probabilities: { label: p }, confidence }`. Synthetic samples: a clear one saturated (1/0/0), an ambiguous one spread 0.16 / 0.03 / 0.81 with `confidence` 0.72, which the starting `CHOICE_MIN` of 0.85 turns into `'unknown'`. One request with a choice, a noul and a score question together was answered in one call: a noul answer is `{ type, noul }` (0.09), a score answer is `{ type, score, legend, probabilities, confidence }` (1.23 over four levels). Log the reply's `model`; sending the served version after the first call (a pin) is optional. The jev mod's default OpenRouter id `typesafe/jev-1.13` was served too (as `typesafe/jev-1.13-20260917`, HTTP 200). OpenRouter's public `GET /api/v1/models` lists only `typesafe/jev-router`, not these ids: do not check an id against it. The jev mod's code notes that OpenRouter's `/api/v1/…` paths answer 404 (not tested here). TypeSafe's own `https://api.typesafe.ai/v1/systemone` (model `jev-latest`, key `TYPESAFE_API_KEY`): not tested. The OpenRouter route also ran inside a mod on 2026-12-13 (`$.env.get` and `$.http.fetch`, Claude Code 2.1.346), where `timeoutMs: 1` rejected the call.
- Errors: 401 bad key, 422 invalid request, 429 rate limit, 529 overloaded. Retry only 429 and 529, with a capped exponential backoff and a capped `Retry-After`. Give each request a `timeoutMs` of about 12000 (30 s when absent): past it the request is canceled and the call rejects, so treat that as not judged. Parse the reply strictly and fail closed.
- `$.jev.ask` and the direct fetch take several questions in one request over shared state (the state is billed once, each question adds tokens). TypeSafe documents for Jev: 64k tokens for state plus all questions, 32k for state plus the longest question, 1,200 requests per minute; not measured on the OpenRouter route. "One item per call" applies to `llm-ext` only. Cache by a hash of `{ model, state, questions }`, and cache only complete answers.
- Not tested, so not offered as working: `$.mcp.call('jev', …)` to a user-level jev MCP server (`$.mcp.connect` reaches only servers the plugin's own manifest lists); a direct fetch to the local mlx-decision server (reach it through `llm-ext --profile local-decision`); the quicksilver and jgrep command-line classifiers (`node <path>/qs.mjs classify --labels a,b --items <file> --json`, `jgrep --rows <file> --questions <q.json> --json`; each needs its own install and provider key); ScaleDown `classify-1` (`POST https://api.scaledown.ai/classify`, header `x-api-key`, body `{ text, labels }`). Not offered either: `$.model.classify(text, labels)` returns a bare label or `undefined` with no probabilities (the engine type copies found mention Claude Code 2.1.332 at most; the 2.1.340 types were not checked), so it cannot meet the contract; it rejects on failure, so wrap it in try/catch. A person who wants nothing sent outside their Claude account gets `--profile local-decision` (try it first) or no model-backed mod.
- Models these routes reach: Jev (TypeSafe, and through OpenRouter, Vercel, Cloudflare or LiteLLM); elephant-1 on a local mlx-decision server, through `llm-ext` only; perplexity pplx-decider, through the `free-decider` profile.

## B18. Processes, files, network, environment

- `$.process.run(['git','status'], { timeoutMs })` → `{ exitCode, stdout, stderr }` whatever the exit code; rejects if the program cannot start or times out (30 s default, 10 min max): wrap it. No shell: argv is an array. On Windows prefer absolute paths for non-PATH binaries.
- `$.fs.read(path)` or `{ as: 'bytes' }` → `{ base64 }`; `$.fs.write` replaces the whole file; `$.fs.list` is one level; 4 MiB per file; `$.fs.stat(p, { resolve: true }).realPath`.
- `$.http.fetch(url, init)` → `{ status, ok, headers, text }`; 30 s, 5 redirects, 4 MiB; drops `Authorization` on a cross-origin redirect.
- `$.env.get('HOME')` with a literal name. `$.settings.read`, `$.session.usage()` (`context.tokens/window/percent`, `rateLimits`, `cost.usd`), `$.session.messages()` (`{ role, text, toolUses }`, newest 4,096), `$.session.cwd()`, `$.session.root()`, `$.session.repo()`, `$.session.surfaces()` (empty means headless).
- `$.prompt.fill({ text, mode: 'replace' | 'append' | 'insert' })` drafts into the prompt box (template `reply-choices`); `$.ui.copy({ text, surface: e.surface })`; `$.ui.selection()` returns the mouse selection.

## B19. Start a turn from the background, message other sessions

- `$.prompt.submit({ text })` queues a prompt for when the session is idle and resolves when that turn **starts**; never await it inside a hook that runs during a turn. `asUser: true` sends it as the person's words.
- `$.session.send({ to: { sessionId } | { agentId } | address, text })` → `{ isDelivered, reason? }`. Incoming messages pass `session.receive` (`{ consumed: reason }` hides one from Claude). Do not trust the sender's name.

## B20. Subagents

- `$.agent.list()` → `{ id, name, parentId, type, status }`; `agent.spawn` fires on a launch (some named teammates were missed on 2.1.287: track `agentId` on `tool.call`/`turn.complete` too).
- `$.agent.register({...})` declares a subagent type `<plugin>:<name>` (from `session.start` only); `$.agent.spawn({ subagentType })` always runs in the background.

## B21. Grid of cells (`Raster`) and animation (`$.ui.blit`), terminal only

```js
const DEFAULT = 0x01000000
function cellsOf(rows) { return new Uint8Array(Uint32Array.from(rows.flat().flatMap(([ch, fg]) => [ch.codePointAt(0), fg, DEFAULT])).buffer).toBase64() }
if (!('Raster' in $.ui.resolve(e))) return Text({ children: ['This needs the terminal.'] })
Raster({ key: 'grid', columns: 3, rows: 2, cells: cellsOf(rows) })
$.clock.every(100, () => void $.ui.blit({ requestId: PANE, key: 'grid', columns: 3, rows: 2, cells: cellsOf(nextRows()) }).catch(() => {}))
```

- One `Raster` for a grid, never a `Box` per cell; one-cell-wide characters only. The desktop has no `Raster`: draw pixels as `Box` runs (BorjaGM1's `kit/pixels.tsx`), block characters show seams there.
- `Image` (terminal only, kitty and Ghostty, not through tmux or ssh): `source: { png } | { rgba, width, height } | { file, format, generation }`; bump `generation` when a path is reused.

## B22. `Client`: a region with its own keys and pointer

```tsx
<Client key="board" module="./board.tsx" props={{ points }} width={cols} height={rows} />
// board.tsx: export default (props, surface) => { if (surface.state === undefined) { surface.onKey(k => surface.post(k)); surface.every(100, tick) } … }
on('ui.message', { requestId: PANE }, async ($, e) => { /* e.data is what the Client posted */ return {} })
```

- A Client has no `$`; it talks to the hooks module only through `post` → `ui.message`. Failures arrive as `ui.fault`. Ctrl+C, Ctrl+Z and Esc never reach it. Some desktop builds drew a placeholder for it: check first. Games: `examples/community/cc-arcade/`.

## B23. Sound and speech

- `$.audio.play({ asset: 'sounds/done.wav' })` plays a file of the mod; `$.audio.speak(text)` speaks (first 4,096 characters). Typical trigger: `turn.complete` with a long `durationMs`.
- `play` uses `afplay`: macOS only. A Linux or Windows terminal plays nothing and the call still resolves. On Windows run a constant PowerShell script and pass the path in `env`, never in the command text:
  ```js
  await $.process.run(['powershell', '-NoProfile', '-Command', '(New-Object Media.SoundPlayer $env:MOD_WAV).PlaySync()'],
    { env: { MOD_WAV: soundPath }, timeoutMs: 5000 }).catch(() => {})
  ```
- Sound packs and generators: `resources.md` §5.

## B24. A noun on `$` for other mods

- `on('engine.create', async ($, e, next) => ({ ...await next(e), topo }))` plus a contract `types/index.d.ts`: `export type Topo = {...}; declare module 'claude-code' { interface EngineInterface { topo: Topo } }`, with no imports. Dependents list the plugin under `"dependencies"`. Prefer shared `$.state` unless the contract is an action with a result.

## B25. Animate without redraw storms

```tsx
const frame = atom({ plugin: 'my-mod', key: 'frame' } as const, 0)
let ticker: { cancel: () => void } | undefined
on('turn.start', async ($, e, next) => {                    // tick only while something moves
  ticker?.cancel()
  ticker = $.clock.every(120, () => void update($, frame, n => (n + 1) % FRAMES.length).catch(() => {}))
  return next(e)
})
on('turn.complete', async ($, e, next) => {
  const r = await next(e)
  if (e.agentId === undefined) { ticker?.cancel(); ticker = undefined }
  return r
})
```

- Write only when the drawn value changes (`update` returning the same value writes nothing); every write a drawing reads redraws it, and the desktop blinks on each.
- Terminal grids: mount a keyed `Raster` once and push frames with `$.ui.blit` (B21); a `deny` means the site is gone, so stop until it renders again.
- Desktop: one plain `Svg` with SMIL animates by itself; every band redraw rebuilds it, so start each animation at `begin="-<elapsed>s"` to continue in phase.
- A `Client` module (B22) animates on its own clock on the terminal with no hook traffic.
- Wake for the next change of the shown text, not on a fixed tick: `$.clock.after(msUntilTextChanges, …)`.

## B26. Draw on every surface

```tsx
on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
  const below = await next(e)
  const ui = $.ui.resolve(e)
  if (e.surface === 'terminal' && 'Raster' in ui) return <ui.Box flexDirection="column"><ui.Raster key="art" columns={W} rows={H} cells={cells} />{below}</ui.Box>
  if (e.surface === 'desktop' && 'Svg' in ui) return <ui.Box flexDirection="column"><ui.Svg source={svg} alt="Plan progress" width={e.props.bodyColumns * 8} height={24} />{below}</ui.Box>
  return <ui.Box flexDirection="column"><ui.Text>{oneLine}</ui.Text>{below}</ui.Box>
})
```

- Branch on `e.surface` first: the element table can name an element the surface draws as nothing.
- `Svg` needs `alt`, `width` and `height` in pixels (about 8 px per cell of `bodyColumns`); clicks inside it never reach the mod, so lay `Button`s over it.
- Mobile and Remote Control views draw no mod UI (the VS Code extension draws it from extension 2.1.299; no hotkeys on its Buttons): a toast or the command's text is the fallback.

## B27. Tell the model without the system prompt

```js
on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
  const ran = await next(e)                                           // the edit runs first
  if (ran.deny !== undefined || ran.isError === true) return ran
  const note = await lint($, String(e.file_path))
  return note ? { ...ran, context: [...(ran.context ?? []), note] } : ran   // only the model reads it
})
on('prompt.submit', async ($, e, next) =>
  next({ ...e, context: [...(e.context ?? []), 'Open review threads: 3 (see /threads)'] }))
```

- Works where the built-in guard skips `prompt.compose`. A note on the result arrives exactly when it matters; replace one named block instead of piling notes up.
- A sentence in `tool.describe` (fixed for the session) steers calls before they happen; the deny text corrects them after.

## B28. Do it after the hook returns

```js
on('command.run', { command: 'handoff' }, async ($, e) => {
  $.clock.after(0, () => void $.command.run({ command: 'clear' })
    .then(() => $.prompt.submit({ text: brief, asUser: true })).catch(() => {}))
  return { text: 'Clearing and continuing with the brief.' }
})
```

- `$.command.run` rejects inside a hook the turn is waiting on; `$.prompt.submit` resolves when its turn starts, so awaiting it in such a hook deadlocks; `$.session.compact` is refused mid-turn. Return first, act from a timer.
- Same for heavy work after a tool call or a turn: `void` it from `$.clock.after(0, …)` so the turn never waits.

## B29. State shared by sessions

```js
async function bump($: EngineInterface, id: string) {          // one key per writer: no lost updates
  await $.store.set(`run:${id}`, { at: await $.clock.now(), ok: true })
}
async function board($: EngineInterface) {                       // fold on read
  const keys = (await $.store.keys()).filter(k => k.startsWith('run:'))
  return Promise.all(keys.map(k => $.store.get(k)))
}
```

- `$.store` is one JSON file per plugin that every session and project shares, with no lock: same-key read-modify-write from two sessions loses writes. Prefix keys by project (`hash(await $.session.root())`) and by session where they are per session; prune old keys.
- Only one session should act (play a bed, run a sweep): a lease key with a heartbeat and a takeover delay.
