import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { StarterTurn } from '../types'

const PLUGIN = 'starter-mod'
const BLOCKED = /\bgit\s+push\b[^;&|\n]*(--force(?!-with-lease)\b|\s-[a-z]*f[a-z]*\b)/

const last = atom({ plugin: 'starter-mod', key: 'last' } as const, null as StarterTurn | null)
const isHidden = atom({ plugin: 'starter-mod', key: 'isHidden' } as const, false)
const loaded = atom({ plugin: 'starter-mod', key: 'loaded' } as const, false)

async function loadHidden($: EngineInterface) {
  const saved = await $.store.get('isHidden').catch(() => undefined)
  await update($, isHidden, () => saved === true)
  await update($, loaded, () => true)
}

// `mode` is the live permission_mode from classic inputs, undefined until the first one.
async function isBypass($: EngineInterface, mode: string | undefined): Promise<boolean> {
  if (mode !== undefined) return mode === 'bypassPermissions'
  const p = await $.settings.read({ key: 'permissions' }).catch(() => undefined)
  return typeof p === 'object' && p !== null && (p as { defaultMode?: unknown }).defaultMode === 'bypassPermissions'
}

export const register: Register = on => {
  // Session permission mode, learned from `permission_mode` on classic hook inputs (no $ getter
  // exists); unknown until the first input, and stale until the next PostToolUse after a
  // mid-turn mode switch. Closure-scoped so each load starts unknown. Used by the Bash guard below.
  let permissionMode: string | undefined
  on('classic.UserPromptSubmit', ($, e, next) => {
    permissionMode = (e as { permission_mode?: string }).permission_mode ?? permissionMode
    return next(e)
  })
  on('classic.PostToolUse', ($, e, next) => {
    permissionMode = (e as { permission_mode?: string }).permission_mode ?? permissionMode
    return next(e)
  })
  on('classic.SessionStart', ($, e, next) => {
    permissionMode = (e as { permission_mode?: string }).permission_mode ?? permissionMode
    return next(e)
  })
  let startedAt = 0
  let tools = 0

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await loadHidden($)
    await $.command
      .register({ name: 'starter', description: 'Show or hide the starter band', immediate: true })
      .catch(err => $.ui.log(`${PLUGIN}: /starter not registered: ${String(err)}`, { to: 'debug' }))
    return r
  })

  on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, async ($, e, next) => {
    await loadHidden($)
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (!(await read($, loaded))) await loadHidden($)
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    startedAt = await $.clock.now()
    tools = 0
    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    tools += 1
    // Owner rule: bypassPermissions mode never blocks, so the force-push deny is skipped there.
    // The mode is learned from `permission_mode` on classic hook inputs (no $ getter exists) and
    // that live value wins; before the first one arrives isBypass falls back to the settings
    // permissions.defaultMode (it does not see a --dangerously-skip-permissions launch flag or a
    // Shift+Tab switch until the next classic input).
    if (BLOCKED.test(String(e.command)) && !(await isBypass($, permissionMode))) {
      return { deny: 'Force pushes are blocked by starter-mod. Push a new branch instead.' }
    }
    return next(e)
  }).catch(($, e, next) => (next.called ? next(e) : { deny: 'starter-mod guard failed, the command was not run.' }))

  on('tool.call', { tool: /^(?!Bash$)/ }, ($, e, next) => {
    tools += 1
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId !== undefined) return r
    const seconds = Math.round(((await $.clock.now()) - startedAt) / 1000)
    await update($, last, () => ({ seconds, tools }))
    return r
  })

  on('command.run', { command: 'starter' }, async $ => {
    const hidden = !(await read($, isHidden))
    await update($, isHidden, () => hidden)
    await $.store.set('isHidden', hidden)
    return { text: hidden ? 'Starter band hidden.' : 'Starter band shown.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const turn = await read($, last)
    if (e.props.hasSurvey || turn === null || (await read($, isHidden))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const below = await next(e)
    return (
      <Box flexDirection="column">
        <Text dimColor wrap="truncate-end">
          {`Last turn: ${turn.seconds}s, ${turn.tools} tool calls`}
        </Text>
        {below}
      </Box>
    )
  })
}
