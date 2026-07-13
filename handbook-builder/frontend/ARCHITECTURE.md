# HRC Hub — Frontend Architecture

Structured to grow into the full HR consulting hub. Each domain is a module; adding
compliance, learning, or the Paige agent later = add a folder + a migration + mount routes.

## Layout

```
src/
├── components/          # Generic UI only (Layout, ui.jsx, Icons, badgeStyles)
├── lib/                 # Small utilities: markdown, download, usStates
│                        # PORT SLOT: supabase.ts (singleton!), toast.ts land here
├── data/mock.js         # Mock database. Deleted once Supabase is wired.
├── modules/
│   ├── clients/         # pages/ + repo/
│   ├── dashboard/       # pages/ + repo/
│   ├── leave/           # pages/ + repo/
│   └── handbook/
│       ├── engine/      # compile.js, stateRules.js, templateSample.js, policyLibrary.js
│       ├── pages/       # Handbooks (kanban), HandbookWizard, HandbookPreview
│       └── repo/        # handbookRepo.js
└── App.jsx              # Route registry (state-based; swap for react-router later)
```

## Rules

1. **Repo discipline** — UI never touches data sources directly. Everything goes
   through `modules/*/repo/`. Today repos re-export mock data; when Supabase
   connects, only repo internals change.
2. **Module contract** — domain code lives under `modules/<name>/` with its own
   `pages/`, `repo/`, and (if needed) `engine/`/`components/`. Nothing in one
   module imports another module's internals except via its repo.
3. **client_id everywhere** — the schema (supabase/migrations/0001_init.sql) keys
   every table off clients; RLS by client membership from day one.
4. **AI stays server-side** — Paige lands as edge functions + a
   `modules/handbook-agent/` folder. Her host deps (lib/supabase, lib/toast,
   auth/AuthContext) map to the paths above.

## Port slots (from the hub codebase)

| Target file | Port from | Status |
|---|---|---|
| modules/handbook/engine/compile.js | project/src/lib/handbook/compile.ts (188 ln) | Working mustache-lite + anchor injection stand-in; same contract (pure fn, rules passed in) |
| modules/handbook/engine/stateRules.js | project/src/lib/handbook/state_rules.ts (248 ln) | **SEED PLACEHOLDERS** — the real HR IP goes here, then seeds the state_rules table |
| modules/handbook/engine/templateSample.js | project/src/lib/handbook/template.sample.md | Simplified base template with anchors |
| modules/handbook/engine/policyLibrary.js | project/src/modules/handbook/policyLibrary.ts (420 ln) | Placeholder generateContent + a few STATE_COMPLIANCE_RULES |
| lib/supabase.js | project/src/lib/supabase.ts | Not yet created (Supabase skipped for now) |
| lib/toast.js | project/src/lib/toast.ts | Not yet created |
| src/auth/ | project/src/auth/ | Not yet created |
| supabase/functions/handbook-export/ | hub's handbook-export fn | Not yet copied; rewire to 0001_init.sql table names |

## Engine contract

`compileHandbook({ templateMd, profile, rules, policySections }) -> { md, appliedRules }`

- Template anchors: `<!-- section:KEY -->`; optional-policy slot: `<!-- slot:optional-policies -->`
- Rule shape mirrors the `state_rules` table: `{ state, rule_code, anchor, mode, title, content_md }`
- Modes: `override` (replace section body), `append` (add to section), `addendum` (grouped per-state addenda at document end)

## Growth path

1. **Now**: mock-backed UI + seed engine (this scaffold)
2. Wire Supabase: create project, `supabase db push`, implement repos, add auth/
3. Port real engine content (compile.ts, state_rules.ts, policyLibrary.ts) + handbook-export fn
4. Drop in Paige: refresh paige-export first, mount under modules/handbook-agent/
5. Client portal, policy acknowledgment, compliance calendar, Harper — one module each
