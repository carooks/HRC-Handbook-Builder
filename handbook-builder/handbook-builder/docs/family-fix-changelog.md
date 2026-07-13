# Compiler family-regex fix + AL integrity finding

## What changed in `compile_supplement.py`

Fixed the ND `HR_CONTACT_OVERRIDE` miss at the **family level** rather than per-state, and
in doing so caught a second instance of the same bug class. Root cause for both: the `rep`
and `hr` family recognizers matched **literal single spaces**, but the Word-HTML exports
contain irregular/collapsed double-spaces inside directives, so any spacing-variant fell
through to a one-off fill variable instead of the intended shared token.

Three recognizers rewritten to be whitespace-tolerant (`\s+`) and broadened:

1. **`rep` → `{{ATWILL_ALTER_AUTHORITY}}`** now uses `\s+` between words. Previously
   `[insert  appropriate company representative, e.g. ...]` (double space, seen in Arkansas
   and Kansas) fell through to a one-off `<CODE>_APPROPRIATE_REPRESENTATIVE...` variable.
   This is an at-will/authority field, so a silent per-state fork was the more dangerous of
   the two misses.

2. **`hr` → `{{HR_CONTACT_OVERRIDE}}`** now accepts three lead-ins — `name/contact details`,
   `name of ...`, or bare `contact details` — with `\s+` throughout and an optional trailing
   period. Previously North Dakota's `[or insert contact details for appropriate company
   representative or department]` (no "name/", no "name of") fell through to a one-off
   `ND_CONTACT_DETAILS_...` variable. The two prior hr patterns collapsed into this one.

3. **`polref`** made whitespace-tolerant for consistency (no behavior change observed, but
   removes the same latent fragility).

## Verification

- All 10 held states re-run: preservation **PASS** on every one, gate **PASS**, 0 unresolved.
- North Dakota dropped from 4 → 3 proposals (spurious contact variable folded into shared token).
- Arkansas's spurious representative variable likewise gone; its 4 remaining proposals are all
  genuine judgment items.
- No one-off `CONTACT_DETAILS`/`APPROPRIATE_REPRESENTATIVE` variables survive anywhere in the batch.
- Registered states MS/WY/SD re-checked against the fixed compiler: gate PASS, zero residual
  directives — confirms the broadened regexes do not over-match.
- The change touches only `rep`/`hr`/`polref`; no other family or the preservation oracle.

## Separate finding — needs your attention (NOT caused by this change)

The **`al-supplement-compiled.md` sitting in the project outputs is the OLD, pre-fix version**
with the `IF_AL_ADOPTION_LEAVE_PARITY` boundary bug the last session's handoff says was fixed.
It fails the current gate:

```
BOUNDARY: IF_AL_ADOPTION_LEAVE_PARITY (L136→L150) crosses heading(s) at L[144,146,148]
```

The open `{{#IF_AL_ADOPTION_LEAVE_PARITY}}` (adoption-leave paragraph) has its matching close
stranded down inside the Smoke-Free Workplace paragraph, swallowing the "Safety and Security"
header and part of the smoke-free intro whenever a client doesn't elect adoption-leave parity
— exactly the bug described as resolved. The fix evidently didn't persist into the project
outputs, so **Alabama is currently registered against a buggy compiled file.** This needs the
corrected AL supplement restored (and re-verified) before the next manifest bump. I did not
touch it this session — flagging so it's not lost. If you re-upload the Alabama source `.doc`,
I can recompile it clean through the current pipeline and confirm byte-identical prose.

## Files
- `compile_supplement.py` — updated (rep/hr/polref recognizers)
- `review-drafts/*.md`, `logs/*.json` — 10 held states, refreshed with the fix applied
