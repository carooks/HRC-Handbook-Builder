# Intake Form v2 — Design & Parser Integration

**Files:**
- **`Employee_Handbook_Intake_Form_CLIENT.docx`** — ⭐ **give this one to clients.** 14 pages, 2 columns
  (Question | Your Answer). No technical field keys visible. 147 fields.
- `Employee_Handbook_Intake_Form_v2.docx` — internal/consultant version. Same 147 fields, but shows the
  `FIELD KEY` column so you can see exactly which template variable each question maps to. Useful for
  debugging, mapping, and QA.
- `intake_form_parser.py` — reads **either** version → Intake Contract JSON + validation verdict.

**Both forms parse identically.** The client version hides the field keys as invisible (Word "hidden text")
markers inside the question cell; the parser recovers them. The client never sees a technical key, but the
builder still gets a deterministic key→value mapping. One parser auto-detects which format it's given.

---

## 1. How the form is machine-parseable

### Internal version (3 columns)

| FIELD KEY (do not edit) | Question & guidance | YOUR ANSWER |
|---|---|---|
| `HEADCOUNT_TOTAL` | TOTAL employees *(must equal the three above)* **REQUIRED** | ← client types here |

The parser:
1. Finds every 3-column table whose header cell reads `FIELD KEY`.
2. For each row, takes **column 1 as the key** and **column 3 as the value**. Column 2 (guidance) is ignored entirely.
3. Keys are the exact manifest variable names, so the mapping to templates is direct — no fuzzy matching, no NLP.

### Client version (2 columns)

The key column is removed. Each key survives as a **hidden run** (`<w:vanish/>`) at the top of the question
cell — invisible on screen and in print, but present in the XML. The parser extracts `[[KEY]]` from the hidden
runs and reads the answer from column 2.

**Why not just match on question text?** Because clients reword, reformat, and reflow documents. Matching on
prose is fragile; a hidden key is exact. If a client somehow strips the hidden markers (unlikely — it requires
deliberate action), the parser reports the fields it *did* find, and the wizard collects the rest
conversationally rather than guessing.

Either way: **the client only types in the "YOUR ANSWER" column**, and parsing is deterministic.

**Placeholder denylist.** The parser treats example/placeholder text as EMPTY, never as data: `MM/DD/YYYY`,
`name@company.com`, `(555) …`, `Click or tap here to enter text.`, and the old form's sample values
(`Lakeview Coffee Roasters`, `Maria Delgado`, etc.). This closes a real hole — a plausible-looking company name
extracted from a placeholder is exactly what sails through a lazy review.

**Unanswered ≠ false.** A blank yes/no field parses to `None`, not `False`. This matters enormously: the renderer
deletes a conditional block when its flag is false *or undefined*, so treating "unanswered" as "no" would
silently drop policy content. Blank fields are surfaced, never assumed.

---

## 2. What the form collects (147 fields)

| Section | Contents |
|---|---|
| 1. Company Basics | Name, effective date, logo, terminology, at-will authority |
| 2. Contacts | Contact table (3 required rows + 7 optional), HR override, ethics hotline |
| 3. Workforce ★ | Headcounts, **per-state headcounts (CA/WA/AK)**, FT/PT thresholds, federal contractor |
| 3b. Locations | Operating states, **work localities (city-level)**, physical locations |
| 3c. Business practices | Background checks, driving, on-call, CDL, commission, industry (healthcare/EMS/manufacturing) |
| 4. Policy selection | 13 optional policies opt-in; use-your-own-policy list |
| 5. Policy details | Sick leave, vacation, leave, pay practices, benefits, AI/conduct/safety |
| 6. State supplements | CA (incl. **7 choose-one option groups**), WA, AK, VT, VA, AL — only the states you need |
| 7. Sign-off | Three explicit acknowledgements + name/title/date |

Every field traces to a real variable or flag in `manifest.json`. Nothing is invented; nothing the templates
need is missing.

---

## 3. The three-tier color system (the anti-laziness mechanism)

| Color | Class | Meaning | Count |
|---|---|---|---|
| **RED** | `required` | Blank **blocks approval**. Not a suggestion. | 6 national |
| **AMBER** | `substantive` | **DECISION REQUIRED — no safe default.** Sets a real entitlement (sick days, vacation payout, overtime windows). We deliberately do not guess. | 22 national + state |
| **WHITE** | `cosmetic` | Safe default stated inline ("If blank, we use: Monday through Friday"). | 33 national |

The amber class is the direct answer to the original problem — a client can't lazily skip an entitlement-setting
field and have the system quietly invent a number. The cover page says so explicitly, each amber row repeats it,
and the parser lists every blank amber field in its output.

---

## 4. Validation the parser performs (proven on the sample)

Running the parser on the sample filled form catches:

**Errors (block assembly):**
- `PT_HOURS (32)` must be less than `FT_HOURS (32)` — otherwise employees fall in both categories
- `VACATION_PAYOUT=NO` conflicts with California law, which **requires** payout of accrued vacation
- Missing per-state headcount when CA/WA/AK is in scope (can't select the right sick-leave rules)
- Missing work localities when CA/WA in scope (can't apply Seattle/LA/SF ordinances)
- Headcount arithmetic mismatch; any blank REQUIRED field

**Warnings (raise with the client):**
- 50+ employees → FMLA is force-included; `FMLA_MEASUREMENT` must be answered
- 15+ employees → EEO/ADA/pregnancy/religious accommodations mandatory
- **Boundary probe**: headcount near 15/25/50 → confirm seasonality and 12-month hiring plans
- Federal contractor + marijuana-protective state → drug-free workplace conflict
- Every blank DECISION REQUIRED field, listed by name

---

## 5. How the builder uses it

```
Client fills form  →  uploads to Handbook Builder
                        ↓
              intake_form_parser.py
                        ↓
        Intake Contract JSON + validation verdict
                        ↓
   ┌────────────────────┴────────────────────┐
   │ errors?  → agent walks the client        │
   │            through each one              │
   │ warnings? → agent raises each with        │
   │            consequence-based confirmation │
   └────────────────────┬────────────────────┘
                        ↓
              Validation Gate (code)
                        ↓
                   Renderer
```

**The form is a head start, not a substitute for the wizard.** It pre-fills the conversation so the agent isn't
asking 147 questions from scratch — but every pre-filled value is *unconfirmed*, and the agent still applies
consequence-based confirmation to the high-stakes ones (headcount, states, localities, federal contractor,
effective date) per `WIZARD-LOGIC-SPEC.md` §5.

**Usage:**
```bash
python3 intake_form_parser.py filled_form.docx contract.json
# prints ERRORS + WARNINGS; writes the Intake Contract
```
Requires `python-docx`.

---

## 6. Maintenance

When a new state supplement is compiled, add its section to the form (§6) and its keys to the parser's mapping.
The field keys come straight from the manifest, so the source of truth stays singular. The form generator
script builds the docx from `manifest.json` — regenerate rather than hand-editing, so the form can't drift from
the templates.

## 7. Known limitations

- **Fillable-PDF version not produced.** Word `.docx` was chosen because it round-trips reliably through
  `python-docx` and clients can edit it without special software. A fillable PDF (AcroForm) is possible — each
  field would become a named form field matching the manifest key, which is arguably *more* robust to parse —
  but it's harder for clients to complete on some platforms and can't easily expand for multi-line answers
  (vacation tiers, holiday lists). If you want the PDF version too, it's a straightforward conversion.
- **Contact table and vacation tiers are free-text** in the form (parsed into structure downstream). A future
  version could use sub-tables for stricter structure.
