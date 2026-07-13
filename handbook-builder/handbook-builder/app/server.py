"""Handbook Builder console — FastAPI app (Phase A: review/register, Phase B: client intake)."""
import os, json
from fastapi import FastAPI, Request, Form, HTTPException, File, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

import core, review, intake, db, uploads, handbook_generator

APP_DIR = os.path.dirname(os.path.abspath(__file__))
app = FastAPI(title="Handbook Builder Console")
app.mount("/static", StaticFiles(directory=os.path.join(APP_DIR, "static")), name="static")
tpl = Jinja2Templates(directory=os.path.join(APP_DIR, "templates"))


@app.get("/", response_class=HTMLResponse)
def dashboard(request: Request, status: str = "", q: str = ""):
    rows = core.all_summaries()
    if status:
        rows = [r for r in rows if r["status"] == status]
    if q:
        ql = q.lower()
        rows = [r for r in rows if ql in r["code"].lower() or ql in r["name"].lower()]
    man = core.load_manifest()
    counts = {}
    for r in core.all_summaries():
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    return tpl.TemplateResponse("dashboard.html", {
        "request": request, "rows": rows, "counts": counts, "page": "dashboard",
        "draft_version": man.get("draft_version"), "registered": len(man.get("registered", [])),
        "status": status, "q": q,
    })


@app.get("/state/{code}", response_class=HTMLResponse)
def state_detail(request: Request, code: str):
    code = code.upper()
    if code not in core.STATE_NAMES:
        raise HTTPException(404, "unknown state")
    detail = review.state_detail(code)
    return tpl.TemplateResponse("state.html", {"request": request, "d": detail})


@app.post("/state/{code}/signoff")
def save_signoff(code: str, payload: dict):
    code = code.upper()
    try:
        result = review.save_signoff(code, payload)
    except review.VersionConflict:
        raise HTTPException(409, "This state's log changed since you loaded it — reload and retry.")
    return result


@app.post("/state/{code}/register")
def register(code: str):
    code = code.upper()
    return review.register(code)


@app.post("/state/{code}/recompile")
def recompile(code: str):
    code = code.upper()
    return review.recompile(code)


# ---- Phase B: client intake wizard ------------------------------------------
@app.get("/intake", response_class=HTMLResponse)
def intake_pick(request: Request):
    reg = core.load_manifest().get("registered", [])
    states = [{"code": c, "name": core.STATE_NAMES[c]} for c in sorted(reg) if c in core.STATE_NAMES]
    return tpl.TemplateResponse("intake_pick.html", {"request": request, "states": states})


@app.get("/intake/{code}", response_class=HTMLResponse)
def intake_form(request: Request, code: str):
    code = code.upper()
    if code not in core.load_manifest().get("registered", []):
        raise HTTPException(400, "state is not registered — only registered templates can be filled")
    return tpl.TemplateResponse("intake_form.html", {"request": request, "f": intake.extract_fields(code)})


@app.post("/intake/{code}", response_class=HTMLResponse)
async def intake_generate(request: Request, code: str):
    code = code.upper()
    if code not in core.load_manifest().get("registered", []):
        raise HTTPException(400, "state is not registered")
    form = dict(await request.form())
    ans, fields = intake.build_answers(code, form)
    md = intake.resolve(core.draft_md(code) or "", ans)
    company = ans.get("COMPANY_NAME") or "Client"
    return tpl.TemplateResponse("intake_result.html", {
        "request": request, "code": code, "name": core.STATE_NAMES[code],
        "company": company, "md": md, "html": intake.md_to_html(md),
    })


# ---- Phase B Extended: Client Management ----
@app.get("/clients", response_class=HTMLResponse)
def clients_list(request: Request):
    clients = db.list_clients()
    return tpl.TemplateResponse("clients_list.html", {"request": request, "clients": clients, "page": "clients"})


@app.post("/clients/create")
async def create_client(name: str = Form(...), notes: str = Form("")):
    client_id = db.create_client(name, notes)
    return JSONResponse({"client_id": client_id, "redirect": f"/clients/{client_id}"})


@app.get("/clients/{client_id}", response_class=HTMLResponse)
def client_detail(request: Request, client_id: str):
    client = db.get_client(client_id)
    if not client:
        raise HTTPException(404, "client not found")
    reg = core.load_manifest().get("registered", [])
    states = [{"code": c, "name": core.STATE_NAMES[c]} for c in sorted(reg) if c in core.STATE_NAMES]
    return tpl.TemplateResponse("client_detail.html", {
        "request": request, "client": client, "states": states
    })


@app.post("/wizard/{client_id}/upload")
async def upload_file(client_id: str, file: UploadFile = File(...), file_type: str = Form(...)):
    client = db.get_client(client_id)
    if not client:
        raise HTTPException(404, "client not found")

    # Create temporary handbook record
    handbook_id = db.create_handbook(client_id, "", {}, {})

    # Save file
    file_path = await uploads.save_uploaded_file(file, handbook_id, file_type, client_id)

    # Parse columns (for Excel files)
    if file_type in ['intake_xlsx', 'roster_xlsx']:
        parsed = uploads.parse_excel_columns(file_path)
        return JSONResponse({"handbook_id": handbook_id, "file_path": file_path, **parsed})
    else:
        return JSONResponse({"handbook_id": handbook_id, "file_path": file_path})


@app.post("/wizard/{client_id}/preview")
async def preview_data(client_id: str, request: Request):
    """Preview parsed data after column mapping."""
    try:
        payload = await request.json()
    except:
        raise HTTPException(400, "Invalid JSON")

    file_path = payload.get('file_path')
    column_map = payload.get('column_map')
    file_type = payload.get('file_type')

    try:
        if file_type == 'roster_xlsx':
            from roster import parse_roster
            df = uploads.load_excel(file_path)
            result = parse_roster(df, column_map)
        elif file_type == 'intake_xlsx':
            from roster import parse_intake_form
            df = uploads.load_excel(file_path)
            result = parse_intake_form(df, column_map)
        else:
            result = {}
        return JSONResponse(result)
    except Exception as e:
        raise HTTPException(400, f"Parse error: {str(e)}")


@app.post("/wizard/{client_id}/generate")
async def generate_handbook(request: Request, client_id: str):
    """Generate handbook from selections."""
    client = db.get_client(client_id)
    if not client:
        raise HTTPException(404, "client not found")

    try:
        payload = await request.json()
    except:
        raise HTTPException(400, "Invalid JSON")

    base_template = payload.get('base_template')  # 'national' or 'state_XX'
    selected_states = payload.get('selected_states', [])
    intake_data = payload.get('intake_data', {})
    roster_data = payload.get('roster_data', {})

    handbook_id = db.create_handbook(client_id, base_template, intake_data, roster_data)

    # Generate handbook
    md = handbook_generator.generate_handbook(base_template, intake_data, roster_data, selected_states)
    db.save_handbook_md(handbook_id, md)
    company = intake_data.get("COMPANY_NAME", "Client")

    return tpl.TemplateResponse("handbook_result.html", {
        "request": request,
        "client_id": client_id,
        "handbook_id": handbook_id,
        "company": company,
        "md": md,
        "html": intake.md_to_html(md),
    })


if __name__ == "__main__":
    import uvicorn
    db.init_db()
    uvicorn.run(app, host="127.0.0.1", port=8733)
