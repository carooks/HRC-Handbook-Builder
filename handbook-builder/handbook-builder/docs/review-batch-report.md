# Held-State Batch — v2 Compilation Review Report

*The 10 states held back by the light batch (`light-batch-report.md`) — all contained
`[OPTIONAL:]` blocks and entitlement inserts the v1 compiler correctly refused to guess.
Re-run through `compile_supplement.py` v2 (directive families + auto-proposal). Manifest
still at draft14; nothing registered yet — these are drafts pending consultant sign-off.*

## Bug fixed before this batch could be trusted

`source_expected()` (the preservation oracle's independent "what should survive" path) was
scanning the **entire raw file**, including the `<head><style>` CSS block, while
`html_to_markdown()` correctly restricts itself to `<body>`. Every state's CSS leaked into
the "expected" string, so preservation read FAIL for all 10 — a harness bug, not a content
bug (this is almost certainly the same class of issue behind the "shell-syntax issue" noted
in the last SD/MS/WY regression). Fixed by scoping `source_expected()` to `<body>` and
stripping `<style>`/`<script>` blocks, mirroring `html_to_markdown()`. All 10 states verified
byte-identical prose after the fix — see per-state results below.

**Caveat:** I could not re-run the SD/MS/WY regression itself — their original source `.doc`
files aren't in this session's uploads (only the 10 held states' sources were provided). The
already-registered SD/MS/WY compiled output is unaffected either way (it was produced and
verified before v2 existed), but if you still have those three source files, it's worth a
quick re-run against the fixed oracle just to close the loop on the "unvalidated" flag from
the handoff.

## Results — all 10 mechanically clean

| State | Unresolved | Preservation | Gate | Proposals |
|---|---|---|---|---|
| Idaho | 0 | PASS | PASS | 2 flags |
| Kansas | 0 | PASS | PASS | 1 flag |
| Iowa | 0 | PASS | PASS | 1 variable |
| North Dakota | 0 | PASS | PASS | 3 flags, 1 variable |
| Texas | 0 | PASS | PASS | 3 flags |
| Utah | 0 | PASS | PASS | 1 flag |
| Arkansas | 0 | PASS | PASS | 3 flags, 1 variable |
| Georgia | 0 | PASS | PASS | 3 flags, 1 variable |
| West Virginia | 0 | PASS | PASS | 3 flags |
| Montana | 0 | PASS | PASS | 1 flag, 1 variable |

"Mechanically clean" = no unresolved directives, conditionals balanced, no boundary
crossings, compiled prose byte-identical to source prose with tokens/directives stripped.
**None of these are ready to register** — every proposal below needs a name + default-safety
class sign-off first, per the project rule that nothing is finalized silently.

## Judgment items found (not resolved — flagging for sign-off)

### 1. Split smoking-area clause → two flags for one real-world fact (GA, TX, ID)
GA and TX each got two independent flags for what is one underlying decision — whether the
company designates smoking areas at all:
- `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` / `IF_GA_DESIGNATED_SMOKING_AREAS`
- `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` / `IF_TX_DESIGNATED_SMOKING_AREAS`
- Idaho's version of the same clause is additionally scoped to "employers with five or fewer
  employees," also split in two: `IF_ID_EMPLOYERS_FIVE_FEWER_EXCEPT_AREAS` /
  `IF_ID_EMPLOYERS_FIVE_FEWER_DESIGNATED_SMOKING`

Each pair brackets two different sentence fragments of the *same* policy sentence. Leaving
them as independent flags lets intake answer them inconsistently (one true, one false),
producing a policy that's self-contradictory about whether smoking areas exist. Recommend
merging each pair into a single flag before sign-off — the compiler proposes but deliberately
doesn't merge across separate bracket instances, since that's exactly the kind of call this
architecture reserves for a human.

### 2. West Virginia: same flag legitimately reused at two insertion points
`IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` appears twice in the judgment log — once for the general
meal-break paragraph, once for the minor-employee (under-16) meal-break paragraph. Both
brackets contain byte-identical text ("All nonexempt employees must record their meal
breaks."), so the compiler correctly proposed the same flag name both times rather than
minting two flags for one underlying decision. This looks like correct behavior, not a
duplicate bug — flagging for confirmation, not correction.

### 3. North Dakota: near-miss on the shared HR_CONTACT_OVERRIDE pattern
ND's source phrases the HR-contact fallback as *"or insert contact details for appropriate
company representative or department"* — close to, but not an exact match for, the two
patterns the compiler already recognizes as the shared `HR_CONTACT_OVERRIDE` field
(`insert name/contact details…` / `insert name of appropriate company representative or
department`). Because it didn't match, ND got its own one-off variable,
`ND_CONTACT_DETAILS_APPROPRIATE_REPRESENTATIVE_D` (also cosmetically truncated by the
44-char slug limit), instead of reusing the shared token. Per the manifest's "shared,
defined once" principle (the same one flagged for CA in the handoff), this should almost
certainly collapse into `{{HR_CONTACT_OVERRIDE}}`. Worth widening the `hr()` family regex
so this variant — and any others like it in the remaining 42 states — gets caught
automatically instead of resurfacing per state.

## Files produced
- `review-drafts/{id,ks,ia,nd,tx,ut,ar,ga,wv,mt}-supplement-compiled.md` — 10 compiled drafts
- `logs/{code}-judgment-log.json` — proposals + unresolved-directive record per state, for
  consultant sign-off
- `compile_supplement.py` — fixed (preservation oracle body/style-scoping bug)

## Suggested next step
Work through the judgment items above (merge the smoking-area flag pairs, decide the
ND→HR_CONTACT_OVERRIDE remap, confirm WV's reuse), then re-run `verify_supplement.py` and
register through the same path as SD/MS/WY. After that, 19/50 states + DC compiled, 31 to go.
