# Restart Prompt — Handbook Builder

Paste the block below into a new Claude conversation (or Claude Code in VS Code, with this
folder open) to resume the project with full context.

---

You are helping me continue a project called **Handbook Builder**. I've attached / opened the
project folder. Read `README.md` first, then `docs/review-batch-report.md`,
`docs/family-fix-changelog.md`, and `docs/alabama-recompile-changelog.md` for full context
before doing anything.

**What the project is:** a pipeline (`compile_supplement.py`) that compiles per-state employee
handbook supplements from Word-HTML source exports into clean Markdown. It maps bracketed
fill-in directives to shared template tokens (`{{COMPANY_NAME}}`, `{{HR_CONTACT_OVERRIDE}}`,
`{{ATWILL_ALTER_AUTHORITY}}`, `{{#IF_...}}` conditionals), and for anything it can't map to a
shared family it *proposes* a flag or variable in `logs/<code>-judgment-log.json` rather than
guessing. A preservation oracle enforces that compiled prose is byte-identical to the source
prose, and a gate checks for unresolved directives, balanced conditionals, and no conditional
boundary crossing a heading.

**Hard rules to respect:**
- Never silently finalize a proposed flag/variable — every one needs a human name +
  default-safety class (`cosmetic`/`substantive`) sign-off. The compiler proposes; a human
  decides.
- Never alter legal prose. Formatting (bullets, tokens) is not prose; the wording is.
- Shared tokens are defined once and reused; don't mint per-state one-off variables for
  something that matches a shared family.

**Where things stand:**
- Manifest at draft14. SD/MS/WY registered earlier (pre-v2). AL, AR, ND, TX, UT, WV compiled
  and mechanically clean in `review-drafts/`, pending consultant sign-off. Target is
  19/50 + DC after the pending sign-offs, 31 states to go.
- AL note: the copy here is the CLEAN recompile (14 bullets, gate PASS). A buggy same-named
  version existed previously — don't reintroduce it.

**Open items awaiting decisions (from `docs/review-batch-report.md`):**
1. Merge the split smoking-area flag pairs (GA, TX, ID) into one flag each.
2. Confirm WV's intentional reuse of `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` at two points.
3. Confirm the ND `HR_CONTACT_OVERRIDE` remap after the family-regex fix.

**Known gaps:** `verify_supplement.py`, `light-batch-report.md`, the ID/KS/IA/GA/MT drafts +
logs, and all source `.doc` inputs are referenced in the docs but are NOT in this folder yet.

**My first ask:** After you've read the docs, give me a short status summary in your own words
to confirm you've got the picture, list exactly which files you'd need me to provide to move
forward (e.g. the missing verifier and source docs), and propose concrete resolutions for the
three open judgment items above. Don't modify any files until I confirm.

---
