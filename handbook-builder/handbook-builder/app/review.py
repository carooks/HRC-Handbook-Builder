"""Review/sign-off/register operations for the console. Writes signoff blocks into the same
logs/*.json the pipeline uses; register routes through verify_supplement (identical guarantees)."""
import os, re, json, glob, datetime
import core
import compile_supplement as C
import verify_supplement as V

# ---- Infobrief requirement lookup (lazy) ------------------------------------
_WB = None
_STATUS = {'R': 'Required', 'B': 'Best Practice', 'O': 'Optional', 'N/A': 'N/A', 'N': 'N/A'}


def _norm(s):
    return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower())).strip()


def _policies(code):
    global _WB
    if _WB is None:
        try:
            import openpyxl
            _WB = openpyxl.load_workbook(core.XLSX, data_only=True, read_only=True)
        except Exception:
            _WB = False
    if not _WB or code not in _WB.sheetnames:
        return {}
    pol = {}
    for row in _WB[code].iter_rows(values_only=True):
        if row and row[0] and len(row) > 1 and str(row[1]).strip() in _STATUS:
            pol[_norm(row[0])] = {'status': _STATUS[str(row[1]).strip()],
                                  'ees': (str(row[2]).strip() if len(row) > 2 and row[2] else '')}
    return pol


def _heading_map(md):
    lines = md.split('\n'); cur = None; m = {}
    for i, l in enumerate(lines, 1):
        h = re.match(r'^#{1,3}\s+(.*)', l.strip())
        if h:
            cur = h.group(1).strip()
        m[i] = cur
    return m


def _requirement(code, name, md, hmap, pol):
    mm = re.search(r'\{\{#?/?%s' % re.escape(name), md) or re.search(re.escape(name), md)
    if not mm:
        return None
    head = hmap.get(md.count('\n', 0, mm.start()) + 1)
    if not head:
        return None
    key = _norm(re.sub(r'about this .* supplement', 'about this state supplement', head, flags=re.I))
    row = pol.get(key)
    return {'policy': head, **row} if row else {'policy': head}


# ---- token pills for the rendered draft -------------------------------------
def render_draft(md):
    """Escape HTML, then wrap tokens in styled spans for readable review."""
    import html
    s = html.escape(md)
    s = re.sub(r'\{\{#(IF_[A-Z0-9_]+)\}\}', r'<span class="tok flag">▸\1</span>', s)
    s = re.sub(r'\{\{/(IF_[A-Z0-9_]+)\}\}', r'<span class="tok flag">◂\1</span>', s)
    s = re.sub(r'\{\{(SECTION_CHOICE:[^}]*)\}\}', r'<span class="tok section">\1</span>', s)
    s = re.sub(r'\{\{([A-Z0-9_]+)\}\}', r'<span class="tok var">\1</span>', s)
    s = re.sub(r'(\[\[UNRESOLVED:[^\]]*\]\])', r'<span class="tok unresolved">\1</span>', s)
    return s


def _suggest(p, req):
    """Grounded default recommendation, mirroring the sign-off worksheet."""
    kind, pk = p['kind'], p.get('proposed_kind', '')
    if kind == 'variable':
        cls = p.get('default_class', 'substantive')
        return cls, ('KEEP name' if cls == 'cosmetic' else 'INTAKE FIELD (value per client)')
    if pk in ('choose_one', 'choose_one_group'):
        return 'substantive', 'INTAKE SELECT (one option per client)'
    if pk == 'derived':
        return 'substantive', 'SIZE-GATED (%s)' % (req.get('ees') if req else 'by size')
    if pk == 'section_select':
        return 'substantive', 'CONFIRM SECTION EXTENT'
    st = (req or {}).get('status')
    if st in ('Optional', 'N/A'):
        return 'substantive', 'DEFAULT OFF (policy %s)' % st
    if st == 'Best Practice':
        return 'substantive', 'DEFAULT OFF unless adopted'
    if st == 'Required':
        return 'substantive', 'CONFIRM (policy required; clause optional)'
    return 'substantive', 'REVIEW'


def state_detail(code):
    m = core.load_manifest()
    log = core.load_log(code) or {'proposals': [], 'unresolved': []}
    md = core.draft_md(code) or ''
    pol = _policies(code); hmap = _heading_map(md)
    g = core.gate(code)
    rows = []
    for i, p in enumerate(log['proposals']):
        req = _requirement(code, p['name'], md, hmap, pol)
        sug_cls, sug = _suggest(p, req)
        so = p.get('signoff') or {}
        rows.append({
            'idx': i, 'name': p['name'], 'kind': p['kind'],
            'proposed_kind': p.get('proposed_kind', ''),
            'gates': (p.get('gates') or p.get('desc') or p.get('label') or p.get('note') or '')[:120],
            'assumed_extent': p.get('assumed_extent', ''),
            'requirement': req, 'suggest': sug, 'suggest_class': sug_cls,
            'signed': core.signed_off(p),
            'final_name': so.get('final_name', p['name']),
            'final_class': so.get('final_class', sug_cls),
            'default': so.get('default', ''),
            'by': so.get('by', ''),
        })
    return {
        'code': code, 'name': core.STATE_NAMES[code],
        'registered': code in m.get('registered', []),
        'draft_html': render_draft(md), 'has_draft': bool(md),
        'gate_ok': g['ok'], 'gate_problems': g['problems'],
        'preservation': core.preservation(code),
        'unresolved': log.get('unresolved', []),
        'proposals': rows,
        'pending': sum(1 for r in rows if not r['signed']),
        'log_version': core.version_of(os.path.join(core.LOGS, '%s-judgment-log.json' % code.lower())),
        'manifest_note': m.get('notes', {}).get(code, ''),
    }


# ---- writes -----------------------------------------------------------------
class VersionConflict(Exception):
    pass


def save_signoff(code, payload):
    """payload = {version, by, items: [{idx, final_name, final_class, default}]}. Optimistic lock."""
    lp = os.path.join(core.LOGS, '%s-judgment-log.json' % code.lower())
    with core._LOCK:
        if core.version_of(lp) != payload.get('version'):
            raise VersionConflict()
        log = core.load_log(code)
        by = payload.get('by') or 'console'
        date = datetime.date.today().isoformat()
        for it in payload.get('items', []):
            p = log['proposals'][int(it['idx'])]
            fc = it.get('final_class')
            if fc not in ('cosmetic', 'substantive'):
                continue
            p['signoff'] = {'final_name': it.get('final_name') or p['name'],
                            'final_class': fc, 'default': it.get('default', ''),
                            'by': by, 'date': date}
        json.dump(log, open(lp, 'w', encoding='utf-8', newline='\n'), indent=2)
        return {'ok': True, 'version': core.version_of(lp),
                'pending': sum(1 for p in log['proposals'] if not core.signed_off(p))}


def register(code):
    """Route through verify_supplement's guarantees, then bump the manifest once."""
    g = core.gate(code)
    if not g['ok']:
        return {'ok': False, 'reason': 'gate FAIL', 'problems': g['problems']}
    if core.preservation(code) is False:
        return {'ok': False, 'reason': 'preservation FAIL (compiled prose not byte-identical to source)'}
    log = core.load_log(code)
    pending = [p['name'] for p in (log or {}).get('proposals', []) if not core.signed_off(p)]
    if pending:
        return {'ok': False, 'reason': 'proposals awaiting sign-off', 'pending': pending}
    with core._LOCK:
        m = core.load_manifest()
        if code in m['registered']:
            return {'ok': True, 'already': True, 'draft_version': m['draft_version']}
        m['registered'] = sorted(set(m['registered']) | {code})
        m['draft_version'] = m.get('draft_version', 14) + 1
        m.setdefault('notes', {})[code] = 'registered via console %s' % datetime.date.today().isoformat()
        json.dump(m, open(core.MANIFEST, 'w', encoding='utf-8', newline='\n'), indent=2)
    return {'ok': True, 'draft_version': m['draft_version'], 'registered': len(m['registered'])}


def recompile(code):
    """Recompile a NON-registered state from source (applies decisions.json), refresh draft+log."""
    m = core.load_manifest()
    if code in m.get('registered', []):
        return {'ok': False, 'reason': 'refusing to recompile a registered state'}
    src = core.source_path(code)
    if not src:
        return {'ok': False, 'reason': 'source .doc not found'}
    raw = C.apply_source_closes(C.read_source(src), code)
    proposals = []
    blocks = C.join_open_directives(C.html_to_markdown(raw))
    swept = [(k, C.sweep(v, C.families(code), 'token', proposals)) for k, v in blocks]
    unresolved = [u for _, (_, us) in swept for u in us]
    md = C.emit(C.wrap_section_choices([(k, t) for k, (t, _) in swept], proposals), core.STATE_NAMES[code])
    with core._LOCK:
        open(core.draft_path(code), 'w', encoding='utf-8', newline='\n').write(md)
        json.dump({'state': core.STATE_NAMES[code], 'code': code, 'proposals': proposals,
                   'unresolved': unresolved},
                  open(os.path.join(core.LOGS, '%s-judgment-log.json' % code.lower()), 'w',
                       encoding='utf-8', newline='\n'), indent=2)
    return {'ok': True, 'unresolved': len(unresolved), 'proposals': len(proposals)}
