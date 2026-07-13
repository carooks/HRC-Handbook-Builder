# Handbook Builder Console (Phase A)

Internal web console for reviewing, signing off, and registering compiled state supplements.
Built on the existing pipeline — it imports `compile_supplement.py` / `verify_supplement.py` and
reads/writes the same `manifest.json`, `logs/*.json`, `decisions.json`, and `review-drafts/*.md`.
The JSON files remain the source of truth; sign-off saves use an optimistic version check.

## Run
```
cd handbook-builder/handbook-builder/app
python server.py            # serves http://127.0.0.1:8733
```
Requires `fastapi`, `uvicorn`, `jinja2`, `openpyxl` (all already installed here).

## Screens
- **Dashboard** (`/`) — all 51 jurisdictions by status (registered / ready / held), gate result,
  proposal + pending counts, and the blocker for each. Filter by status or code/name.
- **State detail** (`/state/<CODE>`) — the compiled draft with token pills
  (flags / variables / section-choice / unresolved), and every proposal paired with its
  **Infobrief requirement** (Required / Best Practice / Optional + #EEs) and a grounded suggestion.
  Edit each proposal's final name / class / default, **Save sign-off**, then **Register**
  (routes through the real gate + preservation + sign-off checks) or **Recompile** (non-registered
  states only; applies `decisions.json`).

## API
- `GET  /api/…` — (rendered pages; JSON endpoints are the POST actions below)
- `POST /state/<code>/signoff`  body `{version, by, items:[{idx, final_name, final_class, default}]}` (409 on stale version)
- `POST /state/<code>/register` — gate + preservation + sign-off gated; bumps the manifest once
- `POST /state/<code>/recompile` — recompiles a non-registered state from source

## Notes
- Auth is deferred (run on the internal network). Add SSO before exposing beyond the team.
- Register never bypasses the pipeline guarantees — a state that isn't gate + preservation clean
  and fully signed off cannot be registered.
- Phase B (client intake wizard) will mount as a second view on this same app.
