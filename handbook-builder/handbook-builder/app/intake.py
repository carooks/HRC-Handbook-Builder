"""Phase B — client intake: turn a REGISTERED state's compiled template into a questionnaire, then
resolve the answers into a finished client handbook.

The registered draft carries the template tokens the pipeline produced:
  {{COMPANY_NAME}}, {{ATWILL_ALTER_AUTHORITY}}, {{#IF_HR_CONTACT_OVERRIDE}} {{HR_CONTACT_OVERRIDE}}{{/}}
  {{<CODE>_<var>}}                      -> a value to fill (accrual rate, # days, paid/unpaid, …)
  {{#IF_<flag>}} content {{/IF_<flag>}} -> include the clause iff the flag is on (may nest / be block-level)
Answers are keyed by token name; resolution drops un-selected conditionals and substitutes values.
"""
import os, re
import core

SHARED_VARS = {'COMPANY_NAME': 'Company name',
               'ATWILL_ALTER_AUTHORITY': 'Who may alter the at-will relationship (e.g. "Company President, in writing")',
               'HR_CONTACT_OVERRIDE': 'HR contact detail to insert (if overriding the default)'}
FLAG_RE = re.compile(r'\{\{#(IF_[A-Z0-9_]+)\}\}')
VAR_RE = re.compile(r'\{\{([A-Z0-9_]+)\}\}')


def _heading_at(md, pos):
    return (re.findall(r'^#{1,3}\s+(.*)$', md[:pos], re.M) or ['(top)'])[-1].strip()


# link mutually-exclusive flags that sit ADJACENT in the draft: a conditional's close followed
# (only by glue — whitespace / '*' / rule dashes / an "OR") by the next conditional's open. This
# captures both inline choose-one menus (…OR…) and adjacent parallel section-choice blocks.
_ADJ_RE = re.compile(r'\{\{/(IF_[A-Z0-9_]+)\}\}[\s*\-]*(?:OR[\s*\-]*)?\{\{#(IF_[A-Z0-9_]+)\}\}')

def _radio_groups(md, mutex):
    """Return list of flag-name lists that are mutually exclusive (pick one). `mutex` = set of
    flag names whose kind is choose-one/section-select."""
    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    def union(a, b):
        parent[find(a)] = find(b)
    for m in _ADJ_RE.finditer(md):
        a, b = m.group(1), m.group(2)
        if a in mutex and b in mutex:
            union(a, b)
    groups = {}
    for f in mutex:
        groups.setdefault(find(f), []).append(f)
    # preserve document order within and across groups
    order = {m.group(1): i for i, m in enumerate(FLAG_RE.finditer(md))}
    out = [sorted(v, key=lambda n: order.get(n, 0)) for v in groups.values() if len(v) > 1]
    out.sort(key=lambda g: order.get(g[0], 0))
    return out


def extract_fields(code):
    """Return the questionnaire model for a registered state's draft."""
    md = core.draft_md(code) or ''
    log = core.load_log(code) or {'proposals': []}
    prop = {p['name']: p for p in log['proposals']}

    def meta(name):
        # section-choice flags are {{#IF_<X>}} in the draft but the proposal is named <X>
        # (the wrap added the IF_ prefix), so fall back to the IF_-stripped name.
        p = prop.get(name) or (prop.get(name[3:]) if name.startswith('IF_') else None) or {}
        so = p.get('signoff') or {}
        return {'gates': (p.get('gates') or p.get('desc') or p.get('label') or '')[:160],
                'kind': p.get('proposed_kind', p.get('kind', '')),
                'default': so.get('default', ''), 'class': so.get('final_class', '')}

    shared = {k: (k in md or ('{{#IF_HR_CONTACT_OVERRIDE}}' in md and k == 'HR_CONTACT_OVERRIDE'))
              for k in SHARED_VARS}
    seen_flags, seen_vars, mutex = {}, {}, set()
    # flags in document order
    for m in FLAG_RE.finditer(md):
        name = m.group(1)
        if name == 'IF_HR_CONTACT_OVERRIDE' or name in seen_flags:
            continue
        info = {'name': name, 'heading': _heading_at(md, m.start()), **meta(name)}
        seen_flags[name] = info
        if info['kind'] in ('choose_one', 'choose_one_group', 'section_select'):
            mutex.add(name)
    # variables in document order (skip shared + flags)
    for m in VAR_RE.finditer(md):
        name = m.group(1)
        if name.startswith('IF_') or name in SHARED_VARS or name in seen_vars:
            continue
        seen_vars[name] = {'name': name, 'heading': _heading_at(md, m.start()), **meta(name)}

    # radio groups by adjacency (accurate across multiple menus that share a heading)
    rgroups = _radio_groups(md, mutex)
    grouped = {n for names in rgroups for n in names}

    # order fields by heading (document order of first appearance)
    heading_order = []
    for m in re.finditer(r'^#{1,3}\s+(.*)$', md, re.M):
        h = m.group(1).strip()
        if h not in heading_order:
            heading_order.append(h)
    def hkey(h):
        return heading_order.index(h) if h in heading_order else -1

    sections = {}
    for f in seen_flags.values():
        if f['name'] in grouped:
            continue
        sections.setdefault(f['heading'], {'flags': [], 'vars': [], 'radios': []})['flags'].append(f)
    for v in seen_vars.values():
        sections.setdefault(v['heading'], {'flags': [], 'vars': [], 'radios': []})['vars'].append(v)
    for names in rgroups:
        h = seen_flags[names[0]]['heading']
        sections.setdefault(h, {'flags': [], 'vars': [], 'radios': []})['radios'].append(
            {'heading': h, 'key': names[0], 'options': [seen_flags[n] for n in names]})

    ordered = [(h, sections[h]) for h in sorted(sections, key=hkey)]
    return {'code': code, 'name': core.STATE_NAMES[code],
            'shared': {k: SHARED_VARS[k] for k, present in shared.items() if present},
            'has_hr': '{{#IF_HR_CONTACT_OVERRIDE}}' in md,
            'sections': ordered,
            'n_flags': len(seen_flags), 'n_vars': len(seen_vars)}


# ---- resolution -------------------------------------------------------------
def resolve(md, answers):
    """Drop un-selected conditionals (innermost-first, nesting-safe) and substitute values."""
    guard = 0
    while guard < 20000:
        guard += 1
        m = re.search(r'\{\{#(IF_[A-Z0-9_]+)\}\}((?:(?!\{\{#IF_).)*?)\{\{/\1\}\}', md, re.S)
        if not m:
            break
        keep = bool(answers.get(m.group(1)))
        md = md[:m.start()] + (m.group(2) if keep else '') + md[m.end():]

    def sub(m):
        v = answers.get(m.group(1), '')
        return str(v) if v not in (None, '') else '__________'
    md = VAR_RE.sub(sub, md)

    # tidy artifacts left by dropped conditionals
    md = re.sub(r'\*\*\s*\*\*', '', md)                 # empty bold
    md = re.sub(r'[ \t]{2,}', ' ', md)                  # runs of spaces
    md = re.sub(r'\s+([,.;:!?)\]])', r'\1', md)         # space before punctuation
    md = re.sub(r'\n[ \t]+\n', '\n\n', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    return md.strip() + '\n'


def md_to_html(md):
    """Light Markdown -> HTML for the finished-handbook preview (headings, rules, bullets, bold)."""
    import html
    out, in_ul = [], False
    def inline(t):
        t = html.escape(t)
        return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    for raw in md.split('\n'):
        line = raw.rstrip()
        if re.match(r'^-{5,}$', line):
            if in_ul: out.append('</ul>'); in_ul = False
            out.append('<hr>'); continue
        h = re.match(r'^(#{1,3})\s+(.*)$', line)
        if h:
            if in_ul: out.append('</ul>'); in_ul = False
            out.append('<h%d>%s</h%d>' % (len(h.group(1)), inline(h.group(2)), len(h.group(1)))); continue
        li = re.match(r'^-\s+(.*)$', line)
        if li:
            if not in_ul: out.append('<ul>'); in_ul = True
            out.append('<li>%s</li>' % inline(li.group(1))); continue
        if in_ul: out.append('</ul>'); in_ul = False
        if line.strip():
            out.append('<p>%s</p>' % inline(line))
    if in_ul: out.append('</ul>')
    return '\n'.join(out)


def build_answers(code, form):
    """Turn posted form fields into a token->answer dict for resolve()."""
    fields = extract_fields(code)
    ans = {}
    for k in fields['shared']:
        if form.get(k):
            ans[k] = form.get(k)
    if fields['has_hr']:
        ans['IF_HR_CONTACT_OVERRIDE'] = bool(form.get('IF_HR_CONTACT_OVERRIDE'))
    for h, sec in fields['sections']:
        for f in sec['flags']:
            ans[f['name']] = form.get(f['name']) in ('on', 'true', '1', 'yes')
        for v in sec['vars']:
            ans[v['name']] = form.get(v['name'], '')
        for r in sec['radios']:
            chosen = form.get('radio::' + r['key'])
            for opt in r['options']:
                ans[opt['name']] = (opt['name'] == chosen)
    return ans, fields
