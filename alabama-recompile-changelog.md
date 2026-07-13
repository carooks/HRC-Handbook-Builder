# Alabama recompile — done, plus two compiler bugs it surfaced

## Result

`al-supplement-compiled.md` recompiled clean from source through the current pipeline:
- **Gate PASS** — the `IF_AL_ADOPTION_LEAVE_PARITY` boundary bug is gone. The conditional
  now opens and closes within the adoption-leave paragraph instead of stranding its close
  inside Smoke-Free Workplace. The "Safety and Security" header and smoke-free intro are
  intact.
- **Preservation PASS** — compiled prose is byte-identical to the previously-approved AL
  prose (16,056 chars, both re-normalized with the same oracle). No legal text changed.
- **0 unresolved directives.** 4 flags + 2 variables proposed (in `logs/al-judgment-log.json`),
  awaiting the same sign-off as the other states.
- **14 list bullets restored**, matching the source's 14 `<li>` items exactly.

This file should replace the buggy `al-supplement-compiled.md` currently in the project.

## Two compiler bugs found and fixed to get here

### Bug A — directives with inline bold fell through to UNRESOLVED
AL's HR-contact directive is wrapped in `<strong>` *inside* the brackets:
`[<strong>or insert name/contact details …</strong>]`. After HTML→markdown that becomes
`[**or insert …**]`, and the anchored `hr` family (which expects the keyword right after
`[`) no longer matched, so it dropped to `[[UNRESOLVED]]` and the gate failed.

Fix: added a shared bracket-opener prefix `OPEN = r'\[(?:\s|\*\*)*'` to the anchored families
(company, rep, hr, polref, cond_if, cond_for, fill) so a leading `**` (or whitespace) after
`[` no longer blocks the keyword match. 4 states carry inline-bold directives (AL, GA, TX,
UT); the others matched only because their families use `.*?`, which happened to absorb the
markers — so this closes a latent gap, not just AL's.

### Bug B — list items were being flattened into run-on paragraphs
The bigger find. `html_to_markdown` stripped `<ul>/<li>` tags to nothing, collapsing
enumerated legal conditions (leave-eligibility criteria, etc.) into a single paragraph. The
old AL file had proper bullets; the compiler was silently losing them — and it wasn't just
AL: **8 of the 10 held states have `<li>` lists that were being flattened.**

Fix: `html_to_markdown` now converts `<li>…</li>` to markdown bullets (`-   `) before the
generic tag strip, `emit` renders the new `li` block kind, and `norm_words` strips leading
bullet markers so the preservation oracle still compares prose only (formatting isn't prose).

Verified bullet counts now equal source `<li>` counts across the batch:
AL 14/14, WV 16/16, MT 12/12, KS 9/9, AR 6/6, GA 5/5, ND 4/4, TX 2/2; ID/IA/UT correctly 0.

## Regression check (both fixes)
- All 10 held states: 0 unresolved, preservation PASS, gate PASS.
- Registered MS/WY/SD: gate PASS, unchanged.
- The 10 held drafts in `review-drafts/` have been regenerated with both fixes and now carry
  their proper list structure — they supersede the earlier versions from this session.

## Note on the earlier drafts
The `review-drafts/` and `logs/` from before this AL work had the list-flattening issue.
They've been overwritten with the corrected versions. The judgment items in
`review-batch-report.md` (smoking-flag splits, WV reuse) still stand — those are content
decisions, unaffected by the formatting fixes.

## Files
- `al-supplement-compiled.md` — clean replacement for the project's buggy AL file
- `compile_supplement.py` — updated (OPEN prefix + list handling)
- `review-drafts/*.md`, `logs/*.json` — 10 held states + AL, regenerated with both fixes
