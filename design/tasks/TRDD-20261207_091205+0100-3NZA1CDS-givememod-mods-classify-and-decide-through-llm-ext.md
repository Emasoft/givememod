---
trdd-id: 3NZA1CDS
title: givememod mods classify and decide through llm-ext
column: blocked
status: tasked
created: 2026-12-07T09:12:05+0100
updated: 2026-12-18T14:55:10+0100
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
pre-block-column: backburner
unblock-when: [issue:Emasoft/llm-externalizer-plugin#36 closed]
blocked-by: [gh:Emasoft/llm-externalizer-plugin#36]
blocker-probe: gh issue view 36 --repo Emasoft/llm-externalizer-plugin --json state --jq .state
blocker-holds-if: not-match:CLOSED
implementation-commits: [ad0493c, b718008, a7c87cd, 9e66b9e, 3c3bbe2, cc3403d, 4beef01, 6b05660, 6bb43b0, 6d3d8c3, f2b91e2, 51af837]
---

# givememod mods classify and decide through llm-ext

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-12-18

Blocked on llm-externalizer-plugin#36 (OPEN, llm-ext 14.7.18). Released through givememod 1.1.2, pushed. The owner chose to wait for llm-ext 14.8.0 and change nothing in llm-externalizer.
NEXT, once 14.8.0 is out: try --profile free on classify (commit 235965e5 is said to add it, not tried), then tick box 2 and close.
Body lines saying the card stays backburner, or that work is not pushed, are outdated.

## User order (2026-12-07, verbatim)

> when givememod creates a mod that uses jev or another system-one model, it should use llm-ext for the classifiers/decision functions. llm-ext will take care of using the best and cheapest models remotely or locally. even only free api services if the `--profile free` is used in the command.
Second order: "the addition of the llm-ext was good. but you also need to add all the other ways to use jev or other classifier/system-one models as find in the plugin skills and docs currently installed"
Clarification: "the one i cited were enough, but ok. just remember that jev is bot the only decision model. there are many jev-like system-one models used by the plugins."

## Done

B17 in `plugins/givememod/skills/givememod/references/blocks.md` and step 3 of `SKILL.md`: classifier and decision functions call `llm-ext classify` through `$.process.run`; failures return `unknown` and toast once. Commits ba19041, a8e32c1, a6df7b9, 936c016, 15596ec (local, not pushed).
- B17 routes landed: ad0493c (blocks.md), b718008 (SKILL.md), a7c87cd (techniques.md), 3b3f31b (CHANGELOG). Open: decision-model's keyless fallback spends the plan, same question as the $.model.classify exception.

## Open

- [x] Owner decision: keep or remove the `$.model.classify` exception (a mod kept inside the Claude account). It ships marked "pending the owner's confirmation".
- [ ] llm-ext 14.7.18 refuses `--profile free` on classify (Emasoft/llm-externalizer-plugin#36). B17 falls back to a user-added classifier profile on `perplexity/pplx-decider-v1.3:free`. Revisit when #36 ships.
- [x] B17 free check: replace "if it answers" with "exit 0 and a label in decision.rows[0]".
- [x] Survey every installed plugin skill and doc for ways to call Jev or another classifier model, and add each to blocks.md B17
- Spec for the B17 route edit (scratch copy for the worker): reports_dev/b17-routes/spec.md; the routes are llm-ext (default), $.jev.ask, $.decision.decide, direct System One fetch; confidence bar top>=0.85 and 0.5 ahead; noul >=0.9/<=0.1

## Approval log

- 2026-12-07T09:12:05+0100 — MANDATE issued by main-agent@givememod (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Owner decisions 2026-12-09

USER (verbatim): "ask the advisor about the classify method. you must be flexible in offering various solutions when implementing the mods, so multiple methods to access jev or llm-ext classifiers, or openrouter decision models, etc. but not so flexible to include everything. decide yourself after asking the advisor opinion."
USER (verbatim): "you should integrate some informations from the skill /jevify that is like givememod but for jev and jev like classifiers. extract the informations that givememod could use to develop mods using jev."
ADVISOR (2026-12-09): keep B17 at four routes (llm-ext classify default, $.jev.ask, $.decision.decide, one OpenRouter direct fetch); admission rule = ran on this machine, returns a distribution confident() can gate, distinct access path. Decide the $.model.classify exception and the decision-model keyless Claude fallback once, together. STATUS: pending route-check worker report; SKILL.md:49 and B17 currently state the exception as settled and are under review. Jevify digest in reports_dev/jevify-digest/ (8 ranked edits).
DECIDED 2026-12-09 (agent, after the advisor, per the order above): B17 keeps four routes: llm-ext classify (default), $.jev.ask and $.decision.decide (kept at the owner request, NOT run here, read from source), direct $.http.fetch to https://openrouter.ai/api/alpha/decisions (one live call: HTTP 200, 0.25 s, about $0.000014, probabilities map returned, one saturated sample 1/0/0). Cut: the $.model.classify exception (bare label, no probabilities; engine type copies mention 2.1.332 at most, 2.1.340 types not checked) and decision-model keyless Claude fallback (one-hot, read from code, not run). api.typesafe.ai/v1/systemone, MCP jev, ScaleDown, qs.mjs/jgrep CLI: not tested, not offered. Jevify digest edits applied to B17 (named thresholds, question-design box, errors and retry, batching, request-hash cache). Evidence: reports_dev/classify-route-check, reports_dev/openrouter-decisions-probe, reports_dev/jevify-digest, reports_dev/b17-edit. Card stays backburner; boxes 1-3 not closed.
RESOLVED 2026-12-10: the "STATUS: pending route-check worker report" sentence above and the keyless-fallback question under Done are superseded by the DECIDED entry (commit 3c3bbe2). Open box 1 ticked: the exception was removed. The jevify lines question-design.md:64-97 and :127 were read by the main agent and match B17.
CHECKED 2026-12-12 (agent, after the user's order: make B17 accurate): read jev 0.3.3 and decision-model 0.1.1 (hooks and types) and made three more live OpenRouter decisions calls (evidence: reports_dev/openrouter-decisions-probe/, files 20261212_17*). Findings: the jev mod's default typesafe/jev-1.13 is still served; an ambiguous choice came back 0.16/0.03/0.81 (the starting bar gives 'unknown'); noul and score answers come back as { type, noul } and { type, score, legend, probabilities, confidence }; decision-model returns the endpoint body unchecked, so B17 now reads r.answers?.kind. Commits 4beef01 and 6b05660 (the second corrects a wrong claim in the first). The two mods themselves are still NOT run: typing /decision ask <question> -- <state> once would run decision-model.
RUN 2026-12-13 (agent, goal of 2026-12-13): jev 0.3.3 and decision-model 0.1.1 ran end to end through a scratch mod (Claude Code 2.1.346, OpenRouter key); this supersedes the NOT-run statements above. Found by running and type-checking, fixed in 6d3d8c3 and f2b91e2. The fresh-config default route answered, free-decider answered at cost 0, and --profile free is still refused by llm-ext 14.7.18. Also filed llm-externalizer-plugin#40 (refused --show flag). Evidence: reports_dev/b17-live/ and reports_dev/tsc/.
RELEASED 2026-12-13: B17 shipped in givememod 1.1.0 (pushed to origin main at 62be391 and installed at user scope from the givememod marketplace). Box 2 is the only open item and waits on llm-externalizer-plugin#36.
FACTS 2026-12-13: givememod 1.1.1 released and installed. The #36 fix exists but is unreleased: llm-externalizer commit 235965e5 on dev/after-14.3.0; its 14.8.0 publish waits on CPV (llm-externalizer board, owner answer of 2026-12-07). B17 already tries --profile free first, so it needs no change when that ships; tick box 2 after trying it on the released llm-ext.
