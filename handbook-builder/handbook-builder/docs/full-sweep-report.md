# Full 50 + DC Sweep — Compilation Report

*Run after all 51 jurisdiction source supplements (`State Supplements/*.doc`, Word-HTML
exports) were added to the project. Every jurisdiction was recompiled from source through the
canonical `compile_supplement.py`; a reconstructed `verify_supplement.py` gate was run on each
output. Manifest still at draft14 — **nothing newly registered.** Everything below is a draft
pending consultant sign-off.*

## What was built this session

- **`verify_supplement.py`** — reconstructed from the documented gate spec (the compiler never
  contained it). Checks: (a) no unresolved directives, (b) conditionals balanced, (c) no
  conditional open/close straddling a heading or section rule — reproducing the documented
  `BOUNDARY: NAME (L#->L#) crosses heading(s) at L[...]` format. It was **hardened** to also
  flag **residual raw directive brackets** (a `[Insert …]` / `[Option …]` that survived the
  sweep un-tokenized) — a gap that let Vermont gate-PASS while still carrying an unconverted
  directive; preservation was the only thing catching it before. Also provides a `register`
  path that refuses any state whose judgment-log proposals aren't signed off, and a `batch`
  summary mode.
- **`manifest.json`** — seeded at draft14 with the pre-v2 registered states (MS, SD, WY). No
  manifest file existed in the export; this reconstructs it so registration has a target.
- **Full recompile** of all 51 jurisdictions into `review-drafts/` + `logs/`, normalized to LF
  to match the existing drafts.

**Integrity check:** the six previously-clean drafts (AL, AR, ND, TX, UT, WV) recompiled
**byte-identical** to the versions already in the project (verified against the retained
originals), and the compiler was **not modified** — so no regression was introduced and the
`compile_supplement.py` copies remain byte-identical across the tree.

## Headline *(after the compiler fixes + menu family + family rollout below)*

| Bucket | Count | Jurisdictions |
|---|---:|---|
| **READY** (gate PASS + preservation PASS + 0 unresolved), pending sign-off | 26 | AL AR DE FL GA IA ID IN KS KY LA MO MT NC ND NH OH OK SC TN TX UT VA VT WI WV |
| Already registered (pre-v2) | 3 | MS SD WY |
| **NOT READY** (need more compiler work / human structuring) | 22 | AK AZ CA CO CT DC HI IL MA MD ME MI MN NE NJ NM NV NY OR PA RI WA |

If all 26 READY drafts clear sign-off and register, the manifest reaches **29 jurisdictions** —
well past the old 19/50 target. **163 proposals** await sign-off across the 26 READY states
(each needs a final name + `cosmetic`/`substantive` class). Nothing auto-finalized; **no READY
state is "zero-judgment"** (each has at least one flag or substantive variable).

### Family rollout (this session, after DE/AK proof)
Added keyword/verb families and re-swept: `include …:` / `Add if …:` conditionals, bare
`[For employers …:]`, `OPTION #N` (the `#` form), the fill-in verbs
`identify/indicate/explain/customize/define`, bare `[Company Name]`, and tolerance for the
`i nsert` span-split artifact (Oregon). Guarded against the `OPTIONAL`-prefix collision (a naive
`option` regex matched "OPTIONAL:" as option-id "AL" and corrupted AL/AR flag names — fixed with
a separator lookahead). Net: **DE, FL, OK → READY**; unresolved-bearing states dropped 20 → 8;
the 3 pristine originals stayed byte-identical throughout.

### NOT-READY now falls into three clean buckets
- **Section-choice pending (7):** AK AZ CO MA ME NJ NM — 0 unresolved, preservation PASS; held
  NOT-READY *by design* until a human confirms each `[Accrual/Lump Sum Method]` section's extent.
- **Section-spanning directives (7):** CT MD MN NE NV PA WA — a `[Insert/[Include …]` whose
  content spans a section header (so it correctly won't auto-merge). Same class as section-choice;
  needs "mark + propose" or human structuring. **NV additionally has a malformed source** (its
  `[Optional:` is missing the closing `]`) — the source needs the `]` restored, then it cleans up.
- **One-off unresolved stragglers (8):** CA (`[San Jose]`), DC/MI/OR (nested option-with-condition),
  HI (`[name and address …]`), IL (`[Otherwise, delete …]` definition note), NY (`[employers with
  … should insert …]`), RI (`[51+ Employees]`).

**Two correctness notes from this session:**
- **Vermont** moved into READY once the menu family + multi-paragraph directive handling landed
  (its cross-paragraph `[Insert for employers…]` now resolves).
- **Nevada** moved OUT of READY — and this is a *good* catch. Its source has a **malformed,
  unclosed `[Optional:`** (the `]` is missing), so the directive text was leaking into the
  compiled handbook prose. Preservation couldn't see it (both sides keep the text) and the old
  residual check required a closing `]`; the gate was strengthened to flag unclosed openers too.
  NV needs the source `]` restored (or a manual fix), then it recompiles clean.

## Menu / choose-one directive family (Class A) — implemented, proven on DE + AK

Per decision, built and validated on two states before wider rollout:
- **Shape 2 (nested inline menu)** — `[Insert one of the following: [Option 1 …] OR [Option 2 …]]`.
  New `menu_wrapper` + `option` families emit each option as a mutually-exclusive
  `{{#IF_<ST>_OPTION_…}}` conditional plus a `choose_one_group` proposal. Delaware dropped from
  10 → 2 unresolved (the 2 remaining are a new `[identify …]` verb) and now preserves.
- **Shape 1 (section-label menu)** — `[Accrual Method]` / `[Lump Sum Method]`. Per decision these
  are **not auto-wrapped** (they span multiple headings). The compiler emits a
  `{{SECTION_CHOICE:…}}` marker + a `section_choice` proposal, and the gate flags any such marker
  as **PENDING** so the state stays NOT-READY until a human confirms each section's extent.
  Alaska: 0 unresolved, preservation PASS, correctly held NOT-READY by 4 pending markers.
- **Multi-paragraph directives** — many menus/OPTIONALs open in one paragraph and close several
  paragraphs later. Added `join_open_directives`, which merges consecutive blocks while a bracket
  is open, but **stops at real and bold pseudo-headings and caps the span** so a malformed
  unclosed bracket (Nevada) can't run away and swallow whole sections. Verified a no-op on every
  READY draft except Vermont (its legitimate fix).

Preservation across the batch rose 29 → 39/51 through these changes; the remaining NOT-READY
states are blocked by small family gaps (below) or menus that exceed the join cap.

## Fixes applied this session (low-risk, no judgment) — compiler changed

The compiler *was* modified this session (the three canonical copies re-synced to stay
byte-identical). All 23 READY drafts were re-verified byte-identical after the change — no
prose regression:
- **UTF-16 source decode** (`read_source`): Illinois is UTF-16LE; it was decoding to
  NUL-interleaved garbage (215 spurious unresolved). Now decodes cleanly — IL drops to 9 real
  unresolved and is a normal large state (still NOT READY on menu directives, but tractable).
- **`optional` family OPEN-prefix**: `[**OPTIONAL:** …]` (leading bold before the keyword) no
  longer falls through to UNRESOLVED. Helped DC/HI (still blocked by menu directives).
- **Preservation-oracle `#`/`*` symmetry**: `source_expected` now strips literal `#`/`*` like
  `norm_words` does, so a bare `#` in prose (Nevada's table header "# of 10 Minute Rest Breaks")
  no longer reads as a divergence. **Nevada moved FAIL → READY.**

> **Note on this document:** sections below the headline are a running changelog of the session
> in the order changes were made (e.g. "Nevada → READY" under the low-risk fixes was later
> reversed when the gate was strengthened — see the headline for the authoritative current
> state). The **authoritative, per-state proposal list is [`signoff-worksheet.md`](signoff-worksheet.md)**.

## New judgment item — Delaware source duplicates its PFML section
DE's source contains the entire Paid Family & Medical Leave block **twice** ("Reasons for and
Duration of Leave" and "Providing Notice…" each appear twice; the choose-one menus 4×). The two
copies are **not identical** — one carries a verbose intermittent-leave menu, the other a terse
one — so content-based flag naming correctly produced distinct flags for the variants while
keeping the genuinely-identical top-off menu as reuse. A human must decide whether the duplicate
block is intended (and if the two menu variants are one decision or two). Flagging, not fixing.

## READY states — proposal counts (superseded — see signoff-worksheet.md for all 26)

| Code | State | Flags | Vars |
|---|---|---:|---:|
| AL | Alabama | 4 | 2 |
| AR | Arkansas | 3 | 1 |
| GA | Georgia | 3 | 1 |
| IA | Iowa | 0 | 1 |
| ID | Idaho | 2 | 0 |
| IN | Indiana | 2 | 0 |
| KS | Kansas | 1 | 0 |
| KY | Kentucky | 3 | 1 |
| LA | Louisiana | 3 | 0 |
| MO | Missouri | 3 | 1 |
| MT | Montana | 1 | 1 |
| NC | North Carolina | 3 | 3 |
| ND | North Dakota | 2 | 1 |
| NH | New Hampshire | 7 | 5 |
| OH | Ohio | 2 | 0 |
| SC | South Carolina | 2 | 4 |
| TN | Tennessee | 10 | 3 |
| TX | Texas | 3 | 0 |
| UT | Utah | 1 | 0 |
| VA | Virginia | 6 | 0 |
| WI | Wisconsin | 4 | 3 |
| WV | West Virginia | 3 | 0 |

## NOT-READY taxonomy — why the 26 fail, and what each needs

These fall into a small number of recurring causes. Most failing states hit **several at once**;
the per-state logs carry the full detail.

### A. Nested "menu" / choose-one directives *(largest bucket — needs new families + human judgment)*
The sweep regex only reaches innermost brackets (`\[[^\[\]]*\]`), so multi-choice wrappers
survive partly un-tokenized. Three shapes recur:
- **Accrual menu:** `[Accrual Method]` / `[Lump Sum Method]` — vacation/PTO accrual choose-one.
  → AK, AZ, MA, MI, MN, NE, NJ, NM, OR, PA, WA
- **`[Insert one of the following statements, as applicable: [Option 1 …] OR [Option 2 …] OR]`**
  and `[Option A/B/1/2 …]` blocks. → CA, CT, DE, RI
- **`[INCLUDE FOR EMPLOYERS WITH …: …]` / `[Include for …]`** conditional-include (distinct
  from the recognized `Insert if` / `Insert for employers`). → CO, MD, ME, OK
A menu is *one* underlying decision with N mutually-exclusive answers. Per the project's hard
rule, the compiler must **propose a single choose-one flag**, not guess — this is new family
design, not a mechanical fix.

### B. Directive-keyword / formatting variants the families don't yet match
- **`[**OPTIONAL:** …]` / `[**Optional:** …]`** — the `optional` family wasn't wired to the
  shared `OPEN` bracket-prefix, so a leading `**` before the keyword dropped it to UNRESOLVED.
  **FIXED** (DC/HI improved but still blocked by Class A menu directives).
- **Bare `[Company Name]`** (no "insert"). → FL *(still open — small family addition)*
- **`[indicate …]`** verb instead of "insert". → NY *(still open — small family addition)*

### C. Tables not converted (structure loss)
Rest-break / accrual **`<table>`** schedules flatten into run-on lines (same class as the old
`<li>` flattening bug). Prose survives, but the table structure is lost. → NV, CO (others too).

### D. Preservation-oracle over-stripping *(harness, not content)* — **FIXED**
`norm_words` stripped a literal `#`/`**` from prose before comparison, so a legitimate `#`
(e.g. a table header "# of 10 Minute Rest Breaks") read as a mismatch. Fixed by mirroring the
strip in `source_expected`. **Nevada** — which failed on this alone — is now READY.

### E. Encoding — **FIXED**
**Illinois** source is **UTF-16LE** (all others are UTF-8); the compiler opened as UTF-8, so IL
decoded to garbage (215 spurious unresolved). Fixed via BOM detection in `read_source`. IL now
decodes cleanly (9 real unresolved); it remains NOT READY on Class A menu directives.

## Open judgment items (need human sign-off)

### 1. Split smoking-area flag pairs — now confirmed in **4** states (GA, TX, ID, AL)
Each is one real-world decision (does the company designate smoking areas?) split across two
fragments of the *same* sentence:

| State | Flag 1 (fragment: "except in areas…") | Flag 2 (fragment: "or in designated…") |
|---|---|---|
| GA | `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_GA_DESIGNATED_SMOKING_AREAS` |
| TX | `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_TX_DESIGNATED_SMOKING_AREAS` |
| AL | `IF_AL_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_AL_DESIGNATED_SMOKING_AREAS` |
| ID | `IF_ID_EMPLOYERS_FIVE_FEWER_EXCEPT_AREAS` | `IF_ID_EMPLOYERS_FIVE_FEWER_DESIGNATED_SMOKING` |

Leaving them independent lets intake answer one true / one false → a policy that is
self-contradictory about whether smoking areas exist. **Recommendation:** merge each pair into
a single `substantive` flag (e.g. `IF_<ST>_DESIGNATED_SMOKING_AREAS`) controlling both
fragments. AL is now included (it was not in the original list of three). *Held pending your
review of the exact wording — no change applied yet.*

### 2. West Virginia — same flag reused at two points *(confirm)*
`IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` appears at two insertion points wrapping byte-identical
text ("All nonexempt employees must record their meal breaks."). One decision, one flag, reused
— correct behavior. **Recommendation: confirm as-is.**

### 3. North Dakota — `HR_CONTACT_OVERRIDE` remap *(confirm — resolved)*
The family-regex fix folded ND's contact variant into the shared `{{HR_CONTACT_OVERRIDE}}`
token; no one-off `ND_CONTACT_DETAILS_…` variable survives in the ND draft or log.
**Recommendation: confirm.**

## Suggested next steps
1. Sign off the 22 READY states' 95 proposals (name + class each), starting with the smoking-flag
   merges in GA/TX/ID/AL, then register through `verify_supplement.py register`.
2. Decide whether to build the **menu / choose-one** directive family (Class A) — the single
   biggest unlock for the NOT-READY set, and a genuine design decision because a menu encodes a
   mutually-exclusive human choice.
3. Land the small fixes: `optional` OPEN-prefix (Class B), UTF-16 detect for IL (Class E), and
   the oracle `#`-strip (Class D, which alone clears Nevada).
4. Add `<table>` handling (Class C) — mirrors the earlier `<li>` fix.
