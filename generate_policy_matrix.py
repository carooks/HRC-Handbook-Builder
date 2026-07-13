# Generates handbook-builder/frontend/src/modules/handbook/engine/policyMatrix.js
# from the "Infobrief - Required Handbook Policies by State.xlsx" workbook.
# Baseline tiers/sections come from the National tab; per-state overrides and
# state-only supplement policies come from the Summary tab. Run: python generate_policy_matrix.py
import openpyxl, json, re

SRC = r'c:\Users\caroo\Desktop\Projects\HRC Handbook Builder\Infobrief - Required Handbook Policies by State.xlsx'
OUT = r'c:\Users\caroo\Desktop\Projects\HRC Handbook Builder\handbook-builder\frontend\src\modules\handbook\engine\policyMatrix.js'

wb = openpyxl.load_workbook(SRC, data_only=True)

TIER = {'R': 'required', 'B': 'best-practice', 'O': 'optional'}

def tier(v):
    if v is None:
        return None
    s = str(v).strip().upper().replace('*', '')
    return TIER.get(s[0]) if s and s[0] in 'RBO' else None

def norm(name):
    return re.sub(r'\s+', ' ', str(name).replace('\u2019', "'")).strip().lower()

def slug(name):
    s = re.sub(r'[^a-z0-9]+', '_', norm(name)).strip('_')
    return s[:48]

GEN = {
    'social media': 'social',
    'lactation accommodation': 'lactation',
    'holidays': 'holidays',
    'family and medical leave (fed only)': 'fmla',
    'driving for company business': 'vehicle',
}

# ---------- Summary matrix -> per-state tiers keyed by normalized name ----------
sws = wb['Summary']
srows = list(sws.iter_rows(values_only=True))
hdr = None; hidx = None
for i, r in enumerate(srows):
    vals = [str(c).strip() if c is not None else '' for c in r]
    if 'National' in vals and 'CA' in vals:
        hdr = vals; hidx = i; break
colmap = {}
for i, v in enumerate(hdr):
    if v == 'National' or v == 'DC' or (len(v) == 2 and v.isalpha()):
        colmap[i] = v
natcol = [i for i, v in colmap.items() if v == 'National'][0]

summary = {}     # norm(name) -> {'states': {..}, 'section': str, 'name': str, 'national': tier|None}
summary_order = []
ssection = None
for r in srows[hidx + 1:]:
    name = r[0]
    if name is None or str(name).strip() == '':
        continue
    name = str(name).strip()
    nat = tier(r[natcol]) if natcol < len(r) else None
    states = {}
    for i, code in colmap.items():
        if code == 'National':
            continue
        if i < len(r) and tier(r[i]):
            states[code] = tier(r[i])
    if nat is None and not states:
        ssection = name
        continue
    n = norm(name)
    summary[n] = {'states': states, 'section': ssection, 'name': name, 'national': nat}
    summary_order.append(n)

# ---------- National tab -> baseline (sections, tiers, notes) ----------
nws = wb['National']
national = []
seen = set()
nsection = None
national_norms = set()
for r in nws.iter_rows(values_only=True):
    name = r[0]
    if name is None or str(name).strip() == '':
        continue
    name = str(name).strip()
    if name.lower() == 'policy':
        continue
    t = tier(r[1]) if len(r) > 1 else None
    applies = str(r[2]).strip() if len(r) > 2 and r[2] else None
    note = str(r[3]).strip() if len(r) > 3 and r[3] else None
    if t is None:
        # section header (skip the instructional first row)
        if 'REVIEW HANDBOOK GUIDE' in name.upper():
            continue
        nsection = name
        continue
    n = norm(name)
    national_norms.add(n)
    key = slug(name)
    while key in seen:
        key += '_x'
    seen.add(key)
    if applies and applies.strip().lower() in ('all ees', 'er choice'):
        applies = None
    entry = {'key': key, 'label': name, 'section': nsection,
             'states': summary.get(n, {}).get('states', {}), 'national': t}
    if applies:
        entry['applies'] = applies
    if note:
        entry['note'] = note
    if n in GEN:
        entry['genKey'] = GEN[n]
    national.append(entry)

# ---------- Supplement-only policies (in Summary, not National) ----------
supplement = []
for n in summary_order:
    if n in national_norms:
        continue
    d = summary[n]
    if d['national'] is not None:
        # has a national tier in summary but wasn't in National tab; treat as national
        key = slug(d['name'])
        while key in seen:
            key += '_x'
        seen.add(key)
        national.append({'key': key, 'label': d['name'], 'section': d['section'],
                         'states': d['states'], 'national': d['national']})
        continue
    key = slug(d['name'])
    while key in seen:
        key += '_x'
    seen.add(key)
    supplement.append({'key': key, 'label': d['name'], 'section': d['section'], 'states': d['states']})

sections = []
for e in national + supplement:
    if e['section'] and e['section'] not in sections:
        sections.append(e['section'])

module = (
    "// AUTO-GENERATED from 'Infobrief - Required Handbook Policies by State.xlsx'.\n"
    "// Baseline tiers/sections come from the National tab; per-state overrides and\n"
    "// state-only supplement policies come from the Summary tab.\n"
    "// Regenerate via _extract_matrix3.py rather than editing by hand.\n\n"
    "export const SECTIONS = " + json.dumps(sections, ensure_ascii=False) + "\n\n"
    "export const NATIONAL_POLICIES = " + json.dumps(national, ensure_ascii=False, indent=2) + "\n\n"
    "export const SUPPLEMENT_POLICIES = " + json.dumps(supplement, ensure_ascii=False, indent=2) + "\n"
)
open(OUT, 'w', encoding='utf-8').write(module)
print('national:', len(national))
print('supplement:', len(supplement))
print('sections:', len(sections))
print('national w/ overrides:', sum(1 for e in national if e['states']))
print('with genKey:', sum(1 for e in national if 'genKey' in e))
print('sections list:', sections)
