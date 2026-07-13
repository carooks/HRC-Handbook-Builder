#!/usr/bin/env python3
"""
compile_supplement.py (v2) — HTML->markdown + innermost-first directive sweep.

Recognizes recurring directive FAMILIES and AUTO-PROPOSES a token/flag name and a
default-safety class. Every proposal is recorded to a judgment log (--log). Nothing is
finalized silently: a compiled draft that contains proposals must be reviewed before the
state is registered. Unrecognized directives are left as [[UNRESOLVED: ...]] (gate fails).

Families (most specific first):
  shared: [insert company name] -> {{COMPANY_NAME}}
          [insert appropriate company representative ...] -> {{ATWILL_ALTER_AUTHORITY}}
          [or insert name/contact details ...] -> {{#IF_HR_CONTACT_OVERRIDE}} {{HR_CONTACT_OVERRIDE}}{{/}}
          [insert name of policy or National Handbook] -> {{<CODE>_POLICY_REFERENCE}}  (propose var)
  conditional: [Insert if <cond>: <content>]      -> {{#IF_<CODE>_<slug(cond)>}} <content>{{/}}  (propose flag, asked)
               [Insert for employers with <cond>: <content>] -> flag (propose, derived/size)
               [OPTIONAL: <content>]               -> {{#IF_<CODE>_<slug(content)>}} <content>{{/}} (propose flag, asked)
  fill:   [insert <desc>] / [insert: <desc>]       -> {{<CODE>_<slug(desc)>}} (propose var; class by keyword)

Preservation oracle is FAMILY-AWARE: conditional CONTENT is approved text and must survive;
insert descriptions are scaffolding and must NOT appear in output.
"""
import re, sys, argparse, html as _html, json

import os as _os
_DECISIONS = None
def _decisions():
    global _DECISIONS
    if _DECISIONS is None:
        p = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'decisions.json')
        try:
            _DECISIONS = json.load(open(p, encoding='utf-8'))
        except Exception:
            _DECISIONS = {}
    return _DECISIONS

def apply_source_closes(raw, code):
    # Human-confirmed fixes for MALFORMED sources missing a directive's closing ']' (recorded in
    # decisions.json -> source_closes[<code>]). Each entry inserts ']' relative to a CONTIGUOUS
    # text anchor (heading/phrase that survives tag-stripping). Applied to the raw string so BOTH
    # html_to_markdown and the preservation oracle see the same closed directive. Preservation is
    # the safety net: a mis-placed ']' changes prose and fails the oracle, so it can't register.
    for c in _decisions().get('source_closes', {}).get(code, []):
        anchor, where = c['anchor'], c.get('where', 'before')
        i = raw.find(anchor)
        if i < 0:
            continue
        pos = i if where == 'before' else i + len(anchor)
        raw = raw[:pos] + ']' + raw[pos:]
    return raw

def read_source(path):
    # Word-HTML exports are usually UTF-8, but some (e.g. Illinois) are UTF-16LE/BE with a BOM.
    # Reading UTF-16 as UTF-8 mangles the whole file into NUL-interleaved garbage, so detect the
    # BOM and decode accordingly; fall back to UTF-8 with replacement for anything else.
    with open(path, 'rb') as f:
        data = f.read()
    if data[:2] in (b'\xff\xfe', b'\xfe\xff'):
        return data.decode('utf-16')
    if data[:3] == b'\xef\xbb\xbf':
        return data[3:].decode('utf-8', errors='replace')
    return data.decode('utf-8', errors='replace')

STOP = {'the','a','an','of','to','and','or','for','with','their','any','will','be','is','are',
        'in','on','at','all','as','that','this','than','from','by','if','it','its','may','must',
        'employee','employees','company','companys','company\u2019s'}
SUBSTANTIVE_KW = re.compile(r'(time|period|day|week|month|hour|year|amount|number|rate|percent|'
                            r'paid|unpaid|accru|duration|wage|pay|leave|schedule|balance|cap)', re.I)

def slugname(text, maxwords=5, maxlen=44):
    t = re.sub(r'\*+', '', text)
    t = re.sub(r'[^A-Za-z0-9 ]', ' ', t)
    words = [w for w in t.split() if w.lower() not in STOP][:maxwords]
    s = '_'.join(w.upper() for w in words)[:maxlen].strip('_')
    return s or 'UNNAMED'

# ---- family recognizers: each returns dict(token=, plain=, proposal=) or None ----
def families(code):
    def company(m): return dict(token='{{COMPANY_NAME}}', plain='', proposal=None)
    def rep(m):     return dict(token='{{ATWILL_ALTER_AUTHORITY}}', plain='', proposal=None)
    def hr(m):      return dict(token='{{#IF_HR_CONTACT_OVERRIDE}} {{HR_CONTACT_OVERRIDE}}{{/IF_HR_CONTACT_OVERRIDE}}', plain='', proposal=None)
    def polref(m):
        v = code + '_POLICY_REFERENCE'
        return dict(token='{{%s}}' % v, plain='',
                    proposal=dict(kind='variable', name=v, default_class='cosmetic',
                                  default='National Handbook', source=m.group(0)[:80],
                                  note='policy cross-reference'))
    def cond_if(m):
        cond, content = m.group(1).strip(), m.group(2).strip()
        f = 'IF_%s_%s' % (code, slugname(cond))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='asked',
                                  gates=content[:90], condition=cond[:60], source=m.group(0)[:90]))
    def cond_for(m):
        cond, content = m.group(1).strip(), m.group(2).strip()
        f = 'IF_%s_%s' % (code, slugname(cond))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='derived',
                                  gates=content[:90], condition='employers with ' + cond[:50], source=m.group(0)[:90]))
    def optional(m):
        content = m.group(1).strip()
        f = 'IF_%s_%s' % (code, slugname(content))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='asked',
                                  gates=content[:90], source=m.group(0)[:90]))
    def fill(m):
        desc = m.group(1).strip()
        v = code + '_' + slugname(desc)
        cls = 'substantive' if SUBSTANTIVE_KW.search(desc) else 'cosmetic'
        return dict(token='{{%s}}' % v, plain='',
                    proposal=dict(kind='variable', name=v, default_class=cls,
                                  desc=desc[:80], source=m.group(0)[:90]))
    def opt_qualified(m):
        # [OPTIONAL for <cond>: <content>] — a qualifier phrase before the colon is a CONDITION,
        # not prose. Distinct from bare [OPTIONAL: <content>] (handled by `optional`). Without
        # this the qualifier ("for employers that offer paid parental leave") leaked into prose.
        cond, content = m.group(1).strip(), m.group(2).strip()
        f = 'IF_%s_%s' % (code, slugname(cond))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='asked',
                                  gates=content[:90], condition=cond[:60], source=m.group(0)[:90]))
    def option(m):
        # [Option <id> (<cond>) - <text>] — one member of a choose-one menu (Shape 2). Name from
        # the option's CONTENT (unique per clause), not its condition: the same condition phrase
        # ("if employer prohibits …") recurs across several menus in one state, so a condition-based
        # name collides (multiple distinct DE options collapsed to one flag). Content-based names
        # only coincide when the clause text is genuinely identical (legitimate reuse).
        oid = m.group(1).strip(); cond = (m.group(2) or '').strip(); text = m.group(3).strip()
        f = 'IF_%s_OPTION_%s_%s' % (code, slugname(oid, maxwords=2, maxlen=12), slugname(text))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, text, f), plain=text,
                    proposal=dict(kind='flag', name=f, proposed_kind='choose_one',
                                  gates=text[:90], condition=cond[:60], option_id=oid[:20],
                                  source=m.group(0)[:90]))
    def option_insert(m):
        # [OPTION <id> for employers with <size>, insert: <content>] — a size-tiered choose-one
        # (e.g. DC sick-leave accrual by DC-employee count). id + qualifier, content after "insert:".
        oid = m.group(1).strip(); qual = m.group(2).strip(' ,'); text = m.group(3).strip()
        f = 'IF_%s_OPTION_%s_%s' % (code, slugname(oid, maxwords=2, maxlen=12), slugname(qual or text))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, text, f), plain=text,
                    proposal=dict(kind='flag', name=f, proposed_kind='choose_one',
                                  gates=text[:90], condition=qual[:60], source=m.group(0)[:90]))
    def menu_wrapper(m):
        # [Insert one of the following statements, as applicable: <opt tokens> OR <opt tokens> OR]
        # By the time this matches, the inner [Option ...] brackets are already resolved (to
        # {{#IF}} tokens in the token pass, to their plain text in the oracle pass), so we just
        # drop the wrapper scaffolding + the 'OR' connectors and keep the option content.
        # token == plain because the captured group already carries the mode-appropriate text.
        content = re.sub(r'\s*\bOR\b\s*', ' ', m.group(1)).strip()
        prop = None
        if content:
            # name the group from the option CONTENT text (strip the {{…}} option tokens first so
            # the slug is real words, not token names) — keeps groups from different menus distinct.
            clean = re.sub(r'\{\{[^}]*\}\}', ' ', content)
            prop = dict(kind='flag', name='CHOOSE_ONE_%s_%s' % (code, slugname(clean)),
                        proposed_kind='choose_one_group', gates=content[:90],
                        note='mutually-exclusive option group; exactly one member selected at intake',
                        source=m.group(0)[:90])
        return dict(token=content, plain=content, proposal=prop)
    def cond_include(m):
        # [include <qualifier>: <content>] / [Add if <qualifier>: <content>] — a conditional
        # whose keyword is "include"/"add" rather than "insert if". Qualifier is the condition
        # (scaffolding); content is preserved prose.
        cond, content = m.group(1).strip(), m.group(2).strip()
        f = 'IF_%s_%s' % (code, slugname(cond))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='asked',
                                  gates=content[:90], condition=cond[:60], source=m.group(0)[:90]))
    def cond_for_bare(m):
        # [For employers <qualifier>: <content>] — bare employer-size/type conditional (no 'insert').
        cond, content = m.group(1).strip(), m.group(2).strip()
        f = 'IF_%s_%s' % (code, slugname(cond))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, content, f), plain=content,
                    proposal=dict(kind='flag', name=f, proposed_kind='derived',
                                  gates=content[:90], condition='employers ' + cond[:50], source=m.group(0)[:90]))
    def bare_optional_phrase(m):
        # [or Company] / [or the Company] — an optional alternative actor inserted mid-sentence
        # ("the insurance carrier [or Company] will notify…"). Gate the phrase (it is real prose
        # that must survive when selected); do NOT drop it, which would alter the sentence.
        text = m.group(1).strip()
        f = 'IF_%s_%s' % (code, slugname(text))
        return dict(token='{{#%s}} %s{{/%s}}' % (f, text, f), plain=text,
                    proposal=dict(kind='flag', name=f, proposed_kind='asked',
                                  gates=text[:90], source=m.group(0)[:90]))
    def section_method(m):
        # [Accrual Method] / [Lump Sum Method] — a section-label choose-one that spans multiple
        # headings. Per project decision we DO NOT auto-wrap (that would cross headings, which the
        # gate forbids). Emit a visible marker token + a section_choice proposal; a human confirms
        # each section's extent and pairs the alternatives before the state can be registered.
        label = m.group(1).strip()
        f = '%s_SECTION_%s' % (code, slugname(label))
        return dict(token='{{SECTION_CHOICE:%s}}' % f, plain='',
                    proposal=dict(kind='section_choice', name=f, proposed_kind='section_select',
                                  label=label[:40], note='section-level choose-one; human must confirm extent',
                                  source=m.group(0)[:90]))
    # OPEN: bracket opener that tolerates whitespace AND leading bold markers. Some sources
    # wrap directive text in <strong>…</strong> INSIDE the brackets, which html_to_markdown
    # turns into ** right after the '['. Without this, an anchored family (hr/rep/…) fails to
    # match the keyword and the directive falls through to [[UNRESOLVED]] — the AL
    # "[<strong>or insert name/contact details …</strong>]" miss. (The optional family already
    # absorbs interior ** via its own \**.)
    OPEN = r'\[(?:\s|\*\*)*'
    return [
        (re.compile(OPEN + r'(?:insert\s+)?company\s+name\s*\**\s*\]', re.I), company),
        # rep: "[insert appropriate company representative, e.g. ...]" — \s+ tolerates the
        # irregular double-spaces the Word-HTML export leaves inside directives.
        (re.compile(OPEN + r'insert\s+appropriate\s+company\s+representative\b.*?\]', re.I | re.S), rep),
        # hr: any of "name/contact details", "name of ...", or bare "contact details"
        # lead-ins, all pointing at the shared HR_CONTACT_OVERRIDE. \s+ throughout so the
        # export's collapsed/irregular spacing can't force a one-off fill variable
        # (the ND "[or insert contact details for appropriate company representative or
        # department]" miss). Optional trailing period tolerated.
        (re.compile(OPEN + r'or\s+insert\s+(?:name\s*/\s*contact\s+details|name\s+of|contact\s+details)\b.*?\.?\s*\]', re.I | re.S), hr),
        (re.compile(OPEN + r'insert\s+name\s+of\s+policy\s+or\s+National\s+Handbook\s*\]', re.I | re.S), polref),
        (re.compile(OPEN + r'insert\s+if\s+(.*?):\s*(.*)\]', re.I | re.S), cond_if),
        (re.compile(OPEN + r'insert\s+for\s+employers?\s+(?:with\s+)?(.*?):\s*(.*)\]', re.I | re.S), cond_for),
        # conditional-include ("include …:" / "add if …:") and bare "for employers …:" — keyword
        # variants of the insert-if/insert-for conditionals above. Content is preserved prose.
        (re.compile(OPEN + r'include\s+(.*?):\s*(.*)\]', re.I | re.S), cond_include),
        (re.compile(OPEN + r'add\s+(if\s+.*?):\s*(.*)\]', re.I | re.S), cond_include),
        (re.compile(OPEN + r'for\s+employers?\b(.*?):\s*(.*)\]', re.I | re.S), cond_for_bare),
        # menu (Shape 2): wrapper first is fine — inner options are resolved before it matches.
        (re.compile(OPEN + r'insert\s+one\s+of\s+the\s+following\b[^:]*:\s*(.*?)\**\s*\]', re.I | re.S), menu_wrapper),
        # option (size-tiered "insert:" form) must precede the plain option — e.g.
        # "[OPTION 1 for employers with 100 or more DC employees, insert: 37 hours…]".
        (re.compile(OPEN + r'option(?=[\s#])\s*#?\s*(\w+)\b([^:\]]*?)\binsert\s*:?\s*(.*?)\**\s*\]', re.I | re.S), option_insert),
        # option: tolerate "Option 1", "Option A", and "OPTION #1" (the '#' form). The lookahead
        # (?=[\s#]) requires a separator after "option" so this does NOT swallow "OPTIONAL:" (which
        # would otherwise match as option-id "AL" and corrupt existing flag names in AL/AR).
        (re.compile(OPEN + r'option(?=[\s#])\s*#?\s*(\w+)\s*(?:\(([^)]*)\))?\s*\**\s*[-–:]\s*(.*?)\**\s*\]', re.I | re.S), option),
        # OPTIONAL with a qualifier phrase before the colon — must precede bare `optional`.
        # The qualifier may carry ** (a <strong> inside the brackets on the token side that the
        # flat oracle strips to a space); allow * in the class so both paths match identically,
        # else the qualifier leaks into prose on one side only (the Wisconsin WFMLA regression).
        (re.compile(OPEN + r'optional\s+([^:\]]+?)\s*:\s*(.*?)\**\s*\]', re.I | re.S), opt_qualified),
        (re.compile(r'\[(?:\s|\*\*)*optional\**\s*:?\s*(.*?)\**\s*\]', re.I | re.S), optional),
        # section-label choose-one (Shape 1): marker + proposal only, no auto-wrap. Covers the
        # method labels and employer-size section labels (e.g. "[51+ Employees]",
        # "[Fewer than 51 Employees]") that head mutually-exclusive parallel sections.
        (re.compile(r'\[(?:\s|\*\*)*((?:accrual|lump[\s-]*sum)\s+method|(?:fewer\s+than\s+)?\d+\+?\s*(?:or\s+(?:more|fewer))?\s*employees)\s*\**\s*\]', re.I), section_method),
        # bare "[paid or unpaid]" fill-in choice — a value to select (proposed as a variable).
        (re.compile(OPEN + r'(paid\s*\**\s*or\s*\**\s*unpaid)\**\s*\]', re.I), fill),
        # bare descriptive fills that omit the "insert" verb — scoped to the observed lead-ins
        # "[name and address …]" / "[name of …]" (Hawaii insurance-carrier / self-insured contact).
        (re.compile(OPEN + r'(name\s+(?:and\s+address|of)\b.*?)\]', re.I | re.S), fill),
        # bare "[or (the) Company]" optional actor — gate, don't drop.
        (re.compile(OPEN + r'(or\s+(?:the\s+)?company)\s*\]', re.I), bare_optional_phrase),
        # fill: "insert …" (tolerating the "i nsert" span-split artifact seen in Oregon) plus the
        # other fill-in verbs that mark a value/description to substitute (proposed as variables).
        (re.compile(OPEN + r'(?:or\s+)?i\s*nsert:?\s*(.*?)\]', re.I | re.S), fill),
        (re.compile(OPEN + r'(?:identify|indicate|explain|customize|define)\b:?\s*(.*?)\]', re.I | re.S), fill),
    ]

def _clean_heading(s):
    s = re.sub(r'<[^>]+>', '', s); s = _html.unescape(s).replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', s).strip()

def html_to_markdown(raw):
    mb = re.search(r'<body[^>]*>(.*)</body>', raw, re.I | re.S)
    s = mb.group(1) if mb else raw
    s = re.sub(r'<p[^>]*class="[^"]*article-box-heading[^"]*"[^>]*>(.*?)</p>',
               lambda m: '\n\n\x01H2\x02' + _clean_heading(m.group(1)) + '\n\n', s, flags=re.I | re.S)
    s = re.sub(r'<h1[^>]*>(.*?)</h1>', lambda m: '\n\n\x01H1\x02' + _clean_heading(m.group(1)) + '\n\n', s, flags=re.I | re.S)
    s = re.sub(r'<h3[^>]*>(.*?)</h3>', lambda m: '\n\n\x01H3\x02' + _clean_heading(m.group(1)) + '\n\n', s, flags=re.I | re.S)
    s = re.sub(r'</?h[23][^>]*>', '', s, flags=re.I)
    s = re.sub(r'</p\s*>', '\n\n', s, flags=re.I)
    # list items -> markdown bullets (source uses <ul><li>…</li></ul>); do this before the
    # generic tag strip so enumerated legal conditions keep their list structure instead of
    # collapsing into a run-on paragraph. <ul>/<ol> wrappers become paragraph breaks.
    s = re.sub(r'</?(?:ul|ol)\s*>', '\n\n', s, flags=re.I)
    s = re.sub(r'<li[^>]*>(.*?)</li>', lambda m: '\n\x01LI\x02' + m.group(1).strip() + '\n', s, flags=re.I | re.S)
    s = re.sub(r'</?li[^>]*>', '\n', s, flags=re.I)  # any stray unpaired <li>
    s = re.sub(r'<br\s*/?>', '\n', s, flags=re.I)
    s = re.sub(r'</?(b|strong)\s*>', '\x01B\x02', s, flags=re.I)
    s = re.sub(r'<[^>]+>', '', s); s = _html.unescape(s).replace('\xa0', ' ')
    lines = []
    def render_inline(t):
        parts = t.split('\x01B\x02')
        out = ''.join(p if i%2==0 else '**'+p+'**' for i,p in enumerate(parts)) if len(parts)>1 else t
        return re.sub(r'\*\*\s*\*\*', ' ', out)
    for block in re.split(r'\n{2,}', s):
        if not block.strip(): continue
        # a block may hold list items (single-newline separated) mixed with lead-in text
        if '\x01LI\x02' in block:
            for seg in block.split('\n'):
                seg = re.sub(r'[ \t]+', ' ', seg).strip()
                if not seg: continue
                if seg.startswith('\x01LI\x02'):
                    lines.append(('li', render_inline(seg.replace('\x01LI\x02','').strip())))
                else:
                    lines.append(('p', render_inline(seg)))
            continue
        b = re.sub(r'[ \t]+', ' ', block).strip()
        if not b: continue
        for tag, k in (('\x01H1\x02','h1'),('\x01H2\x02','h2'),('\x01H3\x02','h3')):
            if b.startswith(tag): lines.append((k, b.replace(tag,'').strip())); break
        else:
            lines.append(('p', render_inline(b)))
    return lines

def _is_stop_block(k, t):
    # A block a directive must NOT merge across: a real heading, OR a "pseudo-heading" — a
    # paragraph that is entirely bold (e.g. "**Rate of Pay**"), which these Word exports use as
    # a section header without an <h> tag. Short bold connectors like "**OR**" (menu glue) are
    # exempt so genuine multi-option menus still merge.
    if k in ('h1', 'h2', 'h3'):
        return True
    # a real section header is plain bold text; a bold block that CONTAINS a directive bracket
    # (e.g. "**[Option 1 - …]**", a menu member) is content, not a heading — don't stop on it.
    if '[' in t:
        return False
    m = re.fullmatch(r'\*\*\s*([^*]+?)\s*\*\*', t.strip())
    return bool(m and m.group(1).strip().upper() != 'OR' and len(m.group(1).strip()) > 3)

def join_open_directives(blocks, cap=16):
    # Some directives (multi-option "choose-one" menus) span several paragraphs: the '[' opens in
    # one block and the matching ']' is blocks later, with option paragraphs / 'OR' connectors
    # between. The per-block sweep can't close these (each block has an unbalanced bracket), while
    # the flat preservation oracle can — so token output and the oracle disagree. Merge consecutive
    # blocks while a bracket stays open so the whole directive lives in one block. Guard rails:
    #  - stop at a heading / bold pseudo-heading (a directive must never swallow a section header —
    #    that is the boundary rule the gate enforces), and
    #  - cap the span, so a MALFORMED unclosed '[' (e.g. Nevada's '[Optional:' with a missing ']')
    #    can't run away and eat the rest of the document. An open bracket that can't balance within
    #    these limits is left unmerged and surfaces as a residual/boundary gate failure.
    out, i = [], 0
    while i < len(blocks):
        k, t = blocks[i]
        if k in ('h1', 'h2', 'h3') or t.count('[') <= t.count(']'):
            out.append((k, t)); i += 1; continue
        buf, j = t, i + 1
        while j < len(blocks) and buf.count('[') > buf.count(']') \
                and (j - i) <= cap and not _is_stop_block(*blocks[j]):
            buf += ' ' + blocks[j][1]; j += 1
        if buf.count('[') > buf.count(']'):
            out.append((k, t)); i += 1          # never balanced — leave original block untouched
        else:
            out.append((k, buf)); i = j
    return out

def wrap_section_choices(blocks, proposals):
    # Auto-PROPOSE a section-level choose-one wrap for each {{SECTION_CHOICE:<name>}} label (Shape 1).
    # Extent heuristic: from the labeled heading to the next heading of the same-or-higher level.
    # Emits BLOCK-LEVEL {{#IF_<name>}} / {{/IF_<name>}} tokens on their own lines (the gate allows
    # these to span headings, unlike inline conditionals). The {{SECTION_CHOICE:…}} marker is LEFT
    # in place so the gate holds the state PENDING until a human CONFIRMS the extent (then a
    # mechanical step strips the marker + signs off). Prose-neutral: only {{…}} tokens are added.
    LEVEL = {'h1': 1, 'h2': 2, 'h3': 3}
    marks = [(i, k, m.group(1)) for i, (k, t) in enumerate(blocks)
             if k in LEVEL and (m := re.search(r'\{\{SECTION_CHOICE:([^}]*)\}\}', t))]
    if not marks:
        return blocks
    open_at, close_at = {}, {}
    # section_choice proposals share a name across repeated occurrences; consume them in document
    # order so each occurrence's proposal gets its own occurrence's extent.
    pending = {}
    for p in proposals:
        if p.get('kind') == 'section_choice':
            pending.setdefault(p['name'], []).append(p)
    for i, k, name in marks:
        L = LEVEL[k]
        j = next((jj for jj in range(i + 1, len(blocks))
                  if blocks[jj][0] in LEVEL and LEVEL[blocks[jj][0]] <= L), len(blocks))
        flag = 'IF_' + name
        open_at.setdefault(i, []).append(flag)
        close_at.setdefault(j, []).append(flag)
        queue = pending.get(name)
        if queue:
            p = queue.pop(0)
            start = re.sub(r'\{\{[^}]*\}\}', '', blocks[i][1]).strip()
            end = (re.sub(r'\{\{[^}]*\}\}', '', blocks[j][1]).strip() if j < len(blocks) else '(end of supplement)')
            p['assumed_extent'] = 'heading "%s" through the block before "%s"' % (start[:50], end[:50])
            p['note'] = ('section-level choose-one; extent AUTO-PROPOSED (labeled heading -> next '
                         'same/higher heading) — must be human-CONFIRMED before register')
    out = []
    for idx in range(len(blocks) + 1):
        for flag in close_at.get(idx, []):
            out.append(('p', '{{/%s}}' % flag))
        if idx < len(blocks):
            for flag in open_at.get(idx, []):
                out.append(('p', '{{#%s}}' % flag))
            out.append(blocks[idx])
    return out

def sweep(text, fams, mode, proposals):
    guard = 0
    unresolved = []
    while True:
        guard += 1
        if guard > 8000: break
        m = re.search(r'\[[^\[\]]*\]', text)
        if not m: break
        frag = m.group(0)
        hit = None
        for rx, fn in fams:
            mm = rx.fullmatch(frag) or rx.match(frag)
            if mm:
                hit = fn(mm); break
        if hit is None:
            idx = len(unresolved); unresolved.append(frag)
            text = text[:m.start()] + '\x00U'+str(idx)+'\x00' + text[m.end():]
        else:
            if hit.get('proposal') and mode == 'token':
                proposals.append(hit['proposal'])
            text = text[:m.start()] + hit[mode] + text[m.end():]
    for idx, frag in enumerate(unresolved):
        text = text.replace('\x00U'+str(idx)+'\x00', '[[UNRESOLVED: '+frag.strip('[] ')+']]')
    return text, unresolved

def emit(blocks, state):
    title = '%s Supplement' % state
    if blocks and re.sub(r'[#*\s]+',' ',blocks[0][1]).strip().lower() == title.lower(): blocks = blocks[1:]
    out = [title, '']; prev = None
    for k, t in blocks:
        if k in ('h1','h2','h3') and prev is not None and not (prev=='h1' and k in ('h2','h3')):
            out += ['------------------------------------------------------------------------','']
        out += [{'h1':'# ','h2':'## ','h3':'### ','li':'-   '}.get(k,'')+t, '']; prev = k
    return '\n'.join(out).rstrip()+'\n'

def _pn(s):
    s = re.sub(r'\s+([,.;:!?)\]])', r'\1', s); s = re.sub(r'([(\[])\s+', r'\1', s); return s
def norm_words(s):
    s = re.sub(r'\{\{[^}]*\}\}',' ',s); s = re.sub(r'\[\[UNRESOLVED:[^\]]*\]\]',' ',s)
    s = re.sub(r'^-{5,}$',' ',s,flags=re.M)            # section rules ----
    s = re.sub(r'^\s*-\s+',' ',s,flags=re.M)           # markdown bullet markers
    s = re.sub(r'[#*]',' ',s)
    return _pn(re.sub(r'\s+',' ',s).strip())

def source_expected(raw, fams):
    # independent flat path: restrict to <body> (mirrors html_to_markdown), strip any
    # <style>/<script> blocks (their CSS/JS text is not document prose), then strip tags
    # and innermost-unwrap using family PLAIN outputs
    mb = re.search(r'<body[^>]*>(.*)</body>', raw, re.I | re.S)
    s = mb.group(1) if mb else raw
    s = re.sub(r'<style[^>]*>.*?</style>', ' ', s, flags=re.I | re.S)
    s = re.sub(r'<script[^>]*>.*?</script>', ' ', s, flags=re.I | re.S)
    s = re.sub(r'<[^>]+>',' ',s); s = _html.unescape(s).replace('\xa0',' ')
    s = re.sub(r'\{[^}]*\}',' ',s)
    guard=0
    while True:
        guard+=1
        if guard>8000: break
        m = re.search(r'\[[^\[\]]*\]', s)
        if not m: break
        frag=m.group(0); rep=''
        for rx, fn in fams:
            mm = rx.fullmatch(frag) or rx.match(frag)
            if mm: rep = fn(mm)['plain']; break
        else:
            rep=''  # unknown -> treat as scaffolding (drop); token side leaves UNRESOLVED (stripped too)
        s = s[:m.start()] + rep + s[m.end():]
    # mirror norm_words: strip literal #/* so a bare '#' in prose (e.g. a table header
    # "# of 10 Minute Rest Breaks") isn't counted as a divergence when norm_words drops it
    s = re.sub(r'[#*]',' ',s)
    return _pn(re.sub(r'\s+',' ',s).strip())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('state'); ap.add_argument('code')
    ap.add_argument('-o','--out',required=True); ap.add_argument('--log')
    a = ap.parse_args()
    raw = apply_source_closes(read_source(a.src), a.code)
    fams = families(a.code)
    proposals = []
    blocks = join_open_directives(html_to_markdown(raw))
    swept = [(k, sweep(v, fams, 'token', proposals)) for k, v in blocks]
    unresolved = [u for _,(_,us) in swept for u in us]
    wrapped = wrap_section_choices([(k, t) for k, (t, _) in swept], proposals)
    md = emit(wrapped, a.state)
    open(a.out,'w',encoding='utf-8').write(md)
    # preservation: family-aware oracle
    exp_fams = families(a.code)
    preserved = norm_words(md) == source_expected(raw, exp_fams)
    if a.log:
        json.dump({'state':a.state,'code':a.code,'proposals':proposals,'unresolved':unresolved},
                  open(a.log,'w'), indent=2)
    nflags = sum(1 for p in proposals if p['kind']=='flag')
    nvars = sum(1 for p in proposals if p['kind']=='variable')
    print('compiled -> %s' % a.out)
    print('  proposals: %d flags, %d variables | unresolved: %d' % (nflags, nvars, len(unresolved)))
    print('  preservation (family-aware): %s' % ('PASS' if preserved else 'FAIL'))
    for u in unresolved[:5]: print('    [[UNRESOLVED]]', u[:70])

if __name__ == '__main__':
    main()
