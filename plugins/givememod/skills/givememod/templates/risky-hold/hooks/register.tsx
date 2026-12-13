import { atom, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { RiskyLog } from '../types'

const RISKY: { label: string; pattern: RegExp }[] = [
  { label: 'recursive delete', pattern: /\brm\s(?:[^|;&\n]*\s)?(?:-[a-z]*r[a-z]*|--recursive)\b|\bRemove-Item\b.*-Recurse/i },
  { label: 'discard changes', pattern: /\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|checkout\s+--\s+\.|restore\s+\.)/ },
  { label: 'force push', pattern: /\bgit\s+push\b.*(--force\b|-f\b|--force-with-lease\b)/ },
  { label: 'database wipe', pattern: /\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE\s+(TABLE\s+)?\w+)\b|\bDELETE\s+FROM\s+\w+\s*;?\s*$/i },
  { label: 'migration or deploy', pattern: /\b(migrate\s+(reset|fresh)|db:drop|terraform\s+destroy|kubectl\s+delete)\b/ },
]

const log = atom({ plugin: 'risky-hold', key: 'log' } as const, [] as RiskyLog[])

function classify(command: string): string | undefined {
  return RISKY.find(r => r.pattern.test(command))?.label
}

// `mode` is the live permission_mode from classic inputs, undefined until the first one.
async function isBypass($: EngineInterface, mode: string | undefined): Promise<boolean> {
  if (mode !== undefined) return mode === 'bypassPermissions'
  const p = await $.settings.read({ key: 'permissions' }).catch(() => undefined)
  return typeof p === 'object' && p !== null && (p as { defaultMode?: unknown }).defaultMode === 'bypassPermissions'
}

export const register: Register = on => {
  // Owner rule: in bypassPermissions mode a guard must never prompt or block. No $ getter
  // exposes the session permission mode, so it is learned from `permission_mode` on the
  // classic hook inputs; that live value wins. Before the first one arrives (a mod hot-loaded
  // mid-session) the mode is unknown and isBypass falls back to the configured
  // permissions.defaultMode in settings. The fallback does not see a --dangerously-skip-permissions
  // launch flag or a Shift+Tab switch until the next classic input, and the live value is only as
  // fresh as the last of those inputs: after a mid-turn switch away from bypass the guard stays
  // skipped until the next PostToolUse. Kept inside register so each load starts unknown (no state leaks between loads or tests).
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

  // The cast: a build without the PowerShell tool does not list it, and `tsc` rejects the bare name.
  on('tool.call', { tool: ['Bash', 'PowerShell' as 'Bash'] }, async ($, e, next) => {
    const command = String((e as { command?: string }).command ?? '')
    const label = classify(command)
    if (!label) return next(e)
    if (await isBypass($, permissionMode)) return next(e) // after classify: no settings read for a plain command
    let answer = 'Refuse'
    try {
      answer = await $.ui.ask(`Run this ${label}? ${command.slice(0, 300)}`, ['Refuse', 'Run it'])
    } catch {
      answer = 'Refuse'
    }
    await update($, log, l => [...l, { command, answer }].slice(-50))
    if (answer !== 'Run it') {
      return { deny: `risky-hold: the user did not approve this ${label}. Do not retry it; explain what you wanted to do and ask first.` }
    }
    return next(e)
  }).catch(($, e, next) => (next.called ? next(e) : { deny: 'risky-hold: the guard failed, so this command was not run.' }))
}
