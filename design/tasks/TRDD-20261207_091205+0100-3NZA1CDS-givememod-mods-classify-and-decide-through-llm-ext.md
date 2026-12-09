---
trdd-id: 3NZA1CDS
title: givememod mods classify and decide through llm-ext
column: backburner
status: tasked
created: 2026-12-07T09:12:05+0100
updated: 2026-12-09T09:40:26+0100
current-owner: main-agent@givememod
created-by: main-agent@givememod
task-type: docs
min-approval-requirement: none
assignee: main-agent@givememod
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@givememod
approval-datetime: 2026-12-07T09:12:05+0100
---

# givememod mods classify and decide through llm-ext

## User order (2026-12-07, verbatim)

> when givememod creates a mod that uses jev or another system-one model, it should use llm-ext for the classifiers/decision functions. llm-ext will take care of using the best and cheapest models remotely or locally. even only free api services if the `--profile free` is used in the command.
Second order: "the addition of the llm-ext was good. but you also need to add all the other ways to use jev or other classifier/system-one models as find in the plugin skills and docs currently installed"
Clarification: "the one i cited were enough, but ok. just remember that jev is bot the only decision model. there are many jev-like system-one models used by the plugins."

## Done

B17 in `plugins/givememod/skills/givememod/references/blocks.md` and step 3 of `SKILL.md`: classifier and decision functions call `llm-ext classify` through `$.process.run`; failures return `unknown` and toast once. Commits ba19041, a8e32c1, a6df7b9, 936c016, 15596ec (local, not pushed).
- B17 routes landed: ad0493c (blocks.md), b718008 (SKILL.md), a7c87cd (techniques.md), 3b3f31b (CHANGELOG). Open: decision-model's keyless fallback spends the plan, same question as the $.model.classify exception.

## Open

- [ ] Owner decision: keep or remove the `$.model.classify` exception (a mod kept inside the Claude account). It ships marked "pending the owner's confirmation".
- [ ] llm-ext 14.7.18 refuses `--profile free` on classify (Emasoft/llm-externalizer-plugin#36). B17 falls back to a user-added classifier profile on `perplexity/pplx-decider-v1.3:free`. Revisit when #36 ships.
- [ ] B17 free check: replace "if it answers" with "exit 0 and a label in decision.rows[0]".
- [x] Survey every installed plugin skill and doc for ways to call Jev or another classifier model, and add each to blocks.md B17
- Spec for the B17 route edit (scratch copy for the worker): reports_dev/b17-routes/spec.md; the routes are llm-ext (default), $.jev.ask, $.decision.decide, direct System One fetch; confidence bar top>=0.85 and 0.5 ahead; noul >=0.9/<=0.1

## Approval log

- 2026-12-07T09:12:05+0100 — MANDATE issued by main-agent@givememod (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Owner decisions 2026-12-09

USER (verbatim): "ask the advisor about the classify method. you must be flexible in offering various solutions when implementing the mods, so multiple methods to access jev or llm-ext classifiers, or openrouter decision models, etc. but not so flexible to include everything. decide yourself after asking the advisor opinion."
USER (verbatim): "you should integrate some informations from the skill /jevify that is like givememod but for jev and jev like classifiers. extract the informations that givememod could use to develop mods using jev."
ADVISOR (2026-12-09): keep B17 at four routes (llm-ext classify default, $.jev.ask, $.decision.decide, one OpenRouter direct fetch); admission rule = ran on this machine, returns a distribution confident() can gate, distinct access path. Decide the $.model.classify exception and the decision-model keyless Claude fallback once, together. STATUS: pending route-check worker report; SKILL.md:49 and B17 currently state the exception as settled and are under review. Jevify digest in reports_dev/jevify-digest/ (8 ranked edits).
