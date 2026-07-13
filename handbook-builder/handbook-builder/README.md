# Handbook Builder

A pipeline that compiles per-state employee-handbook **supplements** from Word-HTML source
exports into clean Markdown, auto-proposing template tokens/flags where the source has
fill-in directives, while guaranteeing the legal prose survives unchanged.

> **Scope note:** This export is a snapshot of what was in the working project. It is a
> *subset* of the full 50-state effort — only the files that were actually present were
> included. Some things the docs reference (e.g. `verify_supplement.py`,
> `light-batch-report.md`, and source `.doc` files) were **not** in the project and are not
> here. See "Known gaps" below.

## Layout

```
handbook-builder/
├── compile_supplement.py     # the compiler (single canonical copy)
├── review-drafts/            # compiled state supplements, pending consultant sign-off
│   ├── al-supplement-compiled.md
│   ├── ar-supplement-compiled.md
│   ├── nd-supplement-compiled.md
│   ├── tx-supplement-compiled.md
│   ├── ut-supplement-compiled.md
│   └── wv-supplement-compiled.md
├── logs/                     # per-state judgment logs (proposals + unresolved records)
│   ├── al-judgment-log.json
│   ├── ar-judgment-log.json
│   ├── nd-judgment-log.json
│   ├── tx-judgment-log.json
│   ├── ut-judgment-log.json
│   └── wv-judgment-log.json
├── handbooks/                # assembled full handbooks (national + state)
│   ├── National_Handbook_2026.md
│   ├── Washington_2026.md
│   ├── Virginia_2026.md
│   └── Vermont_2026.md
└── docs/                     # changelogs and review reports
    ├── review-batch-report.md
    ├── family-fix-changelog.md
    └── alabama-recompile-changelog.md
```

## How the compiler works (`compile_supplement.py`)

1. **HTML → Markdown** on the source `<body>` only (CSS/`<script>` are excluded), converting
   `<ul>/<li>` into Markdown bullets *before* the generic tag strip.
2. **Directive families** recognize bracketed fill-ins and map them to shared tokens:
   `{{COMPANY_NAME}}`, `{{ATWILL_ALTER_AUTHORITY}}`, `{{HR_CONTACT_OVERRIDE}}`, policy
   references, and conditional blocks (`{{#IF_...}} ... {{/IF_...}}`). Bracket openers
   tolerate leading whitespace and bold markers (`[**...`).
3. **Auto-proposal**: anything not matching a shared family becomes a proposed flag or
   variable, written to `logs/<code>-judgment-log.json` with a `default_class`
   (`cosmetic` / `substantive`) — **never silently finalized**. A human signs off.
4. **Preservation oracle**: an independent path recomputes "what prose should survive" and
   asserts the compiled output is byte-identical to source prose (tokens/bullets stripped).
5. **Gate**: no unresolved directives, balanced conditionals, no boundary crossings
   (a conditional's open/close must not straddle a heading).

## Current state (updated 2026-07-09 — full 50 + DC sweep)

- **Manifest:** draft19. **37 jurisdictions registered.** Latest: CO, ME, AK, AZ, MA, MI, NM
  (section-choice extents auto-wrapped + human-confirmed 2026-07-10) and NV (missing-`]` source
  close confirmed + applied via `decisions.json` `source_closes`). See `docs/tail-status.md`.
  - Pre-v2: MS, SD, WY.
  - Provisional template-default sign-off (flags default *off*/opt-in; per-client values at
    intake): AR, FL, IA, ID, IN, KS, KY, LA, MT, ND, OH, TN, UT, VT, WI, WV.
  - Same, **plus the smoking-flag merge applied** (each split pair → one
    `IF_<ST>_DESIGNATED_SMOKING_AREAS`; prose unchanged; see `decisions.json`): AL, GA, MO, NC,
    NH, OK, SC, TX, VA.
- **READY, held (1):** DE — its source duplicates the entire PFML policy (two variants);
  recommend the document owner pick the canonical block and fix the source, then recompile.
  Do **not** auto-dedupe (legal-prose deletion).
- **NOT READY (22):** section-choice pending human structuring (7: AK AZ CO MA ME NJ NM),
  section-spanning directives (7: CT MD MN NE NV PA WA — NV also has a malformed unclosed
  `[Optional:`), and one-off unresolved stragglers (8: CA DC HI IL MI NY OR RI). NOTE: CT and
  DC still carry an un-merged smoking split — apply the `decisions.json` merge when they clear.
- See `docs/full-sweep-report.md` for the taxonomy, `docs/signoff-proposed.md` for the
  template-default sign-off, and `docs/signoff-worksheet-enriched.md` for per-proposal
  requirement status from the Infobrief spreadsheet.
- New tooling since the export: `verify_supplement.py` (gate + register) and `manifest.json`
  were reconstructed; the compiler gained UTF-16 handling, a menu/choose-one directive family,
  multi-paragraph directive joining, and several keyword/verb families.

## Alabama — read before touching AL

There were two AL files with the same name: an **old buggy** one (adoption-leave conditional
stranded its close inside "Smoke-Free Workplace"; lists flattened) and a **clean recompile**.
The clean recompile is the one included here as `review-drafts/al-supplement-compiled.md`
(14 list bullets intact, "Safety and Security" header present, gate PASS). The buggy one was
**not** carried into this export. If you ever re-import AL from elsewhere, verify the bullets
are present before trusting it.

## Open judgment items (need human sign-off — see `docs/review-batch-report.md`)

1. **Smoking-area flag pairs** (GA, TX, ID): each real-world decision was split into two
   independent flags bracketing fragments of the *same* sentence. Merge each pair before
   sign-off so intake can't answer them inconsistently.
2. **West Virginia** reuse of `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` at two insertion points —
   believed correct; confirm.
3. **North Dakota** `HR_CONTACT_OVERRIDE` remap — the family-regex fix (see
   `docs/family-fix-changelog.md`) folded ND's variant into the shared token; confirm no
   one-off contact variables survive.

## Suggested next step

Work through the judgment items above, then re-run the verifier and register the signed-off
drafts through the same path as SD/MS/WY.

## Known gaps in this export

- `verify_supplement.py` (the registration verifier) is referenced by the docs but was not
  in the project.
- `light-batch-report.md` and the ID/KS/IA/GA/MT compiled drafts + their logs are referenced
  but not present.
- No source `.doc`/Word-HTML inputs are included — only compiled outputs. Recompiling from
  scratch will require the original sources.

## Dedup notes (changes made when packaging this export)

- `compile_supplement__1_.py` was an identical duplicate of `compile_supplement.py` and was
  dropped.
- The AL supplement arrived as `al-supplement-compiled__1_.md` (a browser "(1)" duplicate);
  it was the clean version and has been restored to the canonical name
  `al-supplement-compiled.md`.
