# Tail Status — the 22 unregistered jurisdictions (as of 2026-07-09)

**29 of 51 registered** (manifest draft17). The remaining 22 are grouped by the *one thing each
needs*. None are blocked by missing compiler features — they need a **human decision**, a
**source fix**, or a **dedicated per-state pass**. Automated family/parsing work has been taken
as far as it cleanly goes (every change was regression-checked against the registered drafts).

## 1. Held on a content decision (1)
| State | Issue | Action |
|---|---|---|
| **DE** | Gate + preservation PASS, but the **source duplicates the entire PFML policy** (two drifting variants — verbose vs terse intermittent-leave menus). | Document owner picks the canonical block, deletes the other in the `.doc`, recompiles. Do **not** auto-dedupe (legal-prose deletion). Then DE registers clean. |

## 2. Section-choice — AUTO-WRAPPED, awaiting your confirmation (9)
**AK, AZ, CO, MA, ME, MI, MN, NJ, NM.** Each `[Accrual Method]` / `[Lump Sum Method]` /
`[51+ Employees]`-type label now gets an **auto-proposed section-level wrap**: a block-level
`{{#IF_<CODE>_SECTION_…}} … {{/…}}` around the section (labeled heading → next same-or-higher
heading). The gate permits these block-level conditionals to span headings (unlike inline ones),
so preservation and balance are clean — but the `{{SECTION_CHOICE:…}}` marker is **left in place so
the gate holds each state PENDING until you confirm the extent.** Every proposal records its
`assumed_extent` in the judgment log for review.

**Confirm → register flow (per state):** review the wrap + `assumed_extent`; tell me it's right (or
give a corrected boundary). I then strip the `{{SECTION_CHOICE:…}}` markers, sign off the
`section_select` proposals, re-verify (gate now passes — block-level spans allowed), and register.
*(7 of 9 already preserve cleanly; MN and NJ also have a separate residual to resolve first.)*

## 3. Section-spanning / malformed source (7 left; NV done)
A `[Insert…/Include…]` directive whose closing `]` is missing in the source, so it runs across a
real section heading. **NV** is now RESOLVED: the close point was human-confirmed and applied as a
text-anchored `]` insertion in `decisions.json` `source_closes` (registered 2026-07-10).

**Still open: CT, DC, MD, NE, PA, RI, WA.** I attempted the same anchored-`]` approach for these,
but their openers/close-points are entangled with HTML tags (and several sit right against a
section-choice heading), so a reliable text anchor couldn't be found without risking a mis-placed
bracket in legal prose. **Human action:** add the `]` in the source `.doc` at the intended close
(you can see the exact spot there), then recompile — or tell me a unique nearby phrase and I'll
anchor it like NV. Confirmed close intents are recorded for when the sources are fixed:
CT → after the fixed-year sentence; DC/NE → after the last menu option; MD/RI → after the last
include bullet; PA → after "…or department"; WA → wrap the whole "Return to Work" section.

## 4. Deep / complex supplements — remaining fragments (4)
**CA, IL, NY, OR** — the largest supplements, each with a residual bespoke fragment the general
families don't cover: CA `[San Jose]` (bare proper-noun fill), IL `[Otherwise, delete this
definition…]` (a define-continuation note), NY `[employers with fewer than… should insert…]`
(conditional-insert), OR `[Option 2 (for employers…)]`. Each needs a small per-state decision or
family; not a shared fix.

*(Coding done 2026-07-10 for this tail: tolerant `option` separator (`** -`), `[paid or unpaid]`
fill, employer-size section labels, higher multi-paragraph join cap. Net: MI + RI now preserve
with 0 unresolved; every non-registered state is now blocked by exactly one item above. Pristine
AL/AR/ND and registered VT verified byte-identical after all changes.)*

---
### What was automated to get here (no regressions; registered drafts byte-stable)
- Reconstructed `verify_supplement.py` (gate + register) and `manifest.json`.
- Compiler: UTF-16 decode, oracle `#`/`*` symmetry, `optional` bold-prefix; a menu/choose-one
  family (inline Shape 2 + section-label Shape 1 markers); multi-paragraph directive joining with
  heading/pseudo-heading guards (refined so bold *directive* blocks don't count as headings);
  keyword/verb families (include/add-if, bare for-employers, OPTION #N / size-tiered OPTION…insert,
  identify/indicate/explain/customize/define, bare Company Name, name-fills, `[or Company]`, the
  `i nsert` artifact).
- Smoking-flag split (9 states) merged per `decisions.json`; registered 29 states under provisional
  template-default sign-off (flags default off/opt-in; per-client values at intake).
