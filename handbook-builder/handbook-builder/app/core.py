"""Core integration layer for the Handbook Builder console.

Wraps the existing pipeline (compile_supplement / verify_supplement) and the on-disk artifacts
(manifest.json, logs/*.json, decisions.json, review-drafts/*.md, the Infobrief spreadsheet) so the
web app never reimplements gate/preservation/registration logic. Files remain the source of truth;
writes use an optimistic version (content hash) to avoid clobbering concurrent edits.
"""
import os, sys, re, json, glob, hashlib, threading

APP_DIR = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(APP_DIR)                       # handbook-builder/handbook-builder
ROOT = os.path.dirname(os.path.dirname(PROJ))         # HRC Handbook Builder
SRCDIR = os.path.join(ROOT, "State Supplements")
XLSX = os.path.join(ROOT, "Infobrief - Required Handbook Policies by State.xlsx")
LOGS, DRAFTS = os.path.join(PROJ, "logs"), os.path.join(PROJ, "review-drafts")
MANIFEST, DECISIONS = os.path.join(PROJ, "manifest.json"), os.path.join(PROJ, "decisions.json")

sys.path.insert(0, PROJ)
import compile_supplement as C
import verify_supplement as V

_LOCK = threading.Lock()  # serialize writes (single-process app)

STATE_NAMES = {
 'AL':'Alabama','AK':'Alaska','AZ':'Arizona','AR':'Arkansas','CA':'California','CO':'Colorado',
 'CT':'Connecticut','DE':'Delaware','DC':'District of Columbia','FL':'Florida','GA':'Georgia',
 'HI':'Hawaii','ID':'Idaho','IL':'Illinois','IN':'Indiana','IA':'Iowa','KS':'Kansas','KY':'Kentucky',
 'LA':'Louisiana','ME':'Maine','MD':'Maryland','MA':'Massachusetts','MI':'Michigan','MN':'Minnesota',
 'MS':'Mississippi','MO':'Missouri','MT':'Montana','NE':'Nebraska','NV':'Nevada','NH':'New Hampshire',
 'NJ':'New Jersey','NM':'New Mexico','NY':'New York','NC':'North Carolina','ND':'North Dakota','OH':'Ohio',
 'OK':'Oklahoma','OR':'Oregon','PA':'Pennsylvania','RI':'Rhode Island','SC':'South Carolina',
 'SD':'South Dakota','TN':'Tennessee','TX':'Texas','UT':'Utah','VT':'Vermont','VA':'Virginia',
 'WA':'Washington','WV':'West Virginia','WI':'Wisconsin','WY':'Wyoming'}

# ---- low-level io with optimistic-lock version ------------------------------
def _read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()

def version_of(path):
    """Content hash used as an etag for optimistic concurrency."""
    if not os.path.exists(path):
        return None
    return hashlib.sha1(_read(path).encode('utf-8', 'replace')).hexdigest()[:12]

def load_manifest():
    return json.loads(_read(MANIFEST)) if os.path.exists(MANIFEST) else {'draft_version': 14, 'registered': [], 'notes': {}}

def load_log(code):
    p = os.path.join(LOGS, '%s-judgment-log.json' % code.lower())
    return json.loads(_read(p)) if os.path.exists(p) else None

def draft_path(code):
    return os.path.join(DRAFTS, '%s-supplement-compiled.md' % code.lower())

def draft_md(code):
    p = draft_path(code)
    return _read(p) if os.path.exists(p) else None

def source_path(code):
    hits = glob.glob(os.path.join(SRCDIR, STATE_NAMES.get(code, '') + " Supplement*.doc"))
    return hits[0] if hits else None

# ---- pipeline calls ---------------------------------------------------------
def gate(code):
    p = draft_path(code)
    if not os.path.exists(p):
        return {'ok': False, 'problems': ['no compiled draft']}
    ok, problems = V.gate_file(p)
    return {'ok': ok, 'problems': problems}

def preservation(code):
    """Byte-identical prose check (expensive: recompiles the source). Returns True/False/None."""
    src = source_path(code); md = draft_md(code)
    if not src or md is None:
        return None
    try:
        raw = C.apply_source_closes(C.read_source(src), code)
        return C.norm_words(md) == C.source_expected(raw, C.families(code))
    except Exception:
        return None

def signed_off(p):
    return V.signed_off(p)

# ---- status -----------------------------------------------------------------
def _blocker(code, registered, g, log):
    if registered:
        return 'registered'
    if not g['ok']:
        pr = g['problems'][0]
        if 'PENDING section-choice' in pr:
            return 'section-choice: confirm extent'
        if 'RESIDUAL' in pr:
            return 'residual directive (source fix?)'
        if 'UNRESOLVED' in pr:
            return 'unresolved directive'
        if 'BOUNDARY' in pr:
            return 'boundary crossing'
        return pr[:48]
    if log and any(not signed_off(p) for p in log.get('proposals', [])):
        return 'awaiting sign-off'
    return 'ready to register'

def state_summary(code, manifest=None):
    manifest = manifest or load_manifest()
    registered = code in manifest.get('registered', [])
    log = load_log(code)
    has_draft = os.path.exists(draft_path(code))
    g = gate(code) if has_draft else {'ok': False, 'problems': ['not compiled']}
    props = (log or {}).get('proposals', [])
    pending = sum(1 for p in props if not signed_off(p)) if log else 0
    return {
        'code': code, 'name': STATE_NAMES.get(code, code),
        'registered': registered, 'has_draft': has_draft,
        'gate_ok': g['ok'], 'gate_problem': (g['problems'][0][:70] if g['problems'] else ''),
        'unresolved': len((log or {}).get('unresolved', [])),
        'proposals': len(props), 'pending': pending,
        'status': 'registered' if registered else ('ready' if (g['ok'] and log and pending == 0) else 'held'),
        'blocker': _blocker(code, registered, g, log),
    }

def all_summaries():
    m = load_manifest()
    return [state_summary(c, m) for c in sorted(STATE_NAMES)]
