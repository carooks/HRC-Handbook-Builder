#!/usr/bin/env python3
"""
verify_supplement.py — gate + registration for compiled state supplements.

Reconstructed from the documented spec (README + docs/review-batch-report.md +
docs/family-fix-changelog.md + docs/alabama-recompile-changelog.md). The compiler
(compile_supplement.py) already runs the preservation oracle and records proposals; this
tool provides the two things the compiler does NOT:

  1. GATE — a compiled draft is "mechanically clean" iff:
       (a) no unresolved directives ([[UNRESOLVED: ...]] absent),
       (b) conditionals balanced ({{#IF_X}} ... {{/IF_X}} properly nested), and
       (c) no boundary crossing — a conditional's open/close must not straddle a
           heading or section rule. This is exactly the AL IF_AL_ADOPTION_LEAVE_PARITY
           bug ("BOUNDARY: NAME (L136->L150) crosses heading(s) at L[144,146,148]").

  2. REGISTRATION — bumps a state into manifest.json, but ONLY when the gate passes AND
     every proposal in the state's judgment log has been signed off by a human. Per the
     project's hard rule, nothing is finalized silently: a proposal is "signed off" only
     when it carries a `signoff` object with `final_name` + `final_class`
     (cosmetic|substantive). Missing sign-off => registration refused, pending items listed.

Usage:
  verify_supplement.py gate  <draft.md> [<draft.md> ...]
  verify_supplement.py batch <review-drafts-dir> [--logs <logs-dir>]
  verify_supplement.py register <CODE> --draft <md> --log <log> --manifest <manifest.json>
"""
import re, sys, argparse, json, os, glob

HEADING_RE = re.compile(r'^(?:#{1,3}\s|-{5,}\s*$)')   # markdown heading OR section rule
OPEN_RE  = re.compile(r'\{\{#(IF_[A-Z0-9_]+)\}\}')
CLOSE_RE = re.compile(r'\{\{/(IF_[A-Z0-9_]+)\}\}')
UNRESOLVED_RE = re.compile(r'\[\[UNRESOLVED:')
# A residual directive that the compiler failed to convert to a token or to mark [[UNRESOLVED]].
# Two ways this happens:
#  - nested "menu" directives ([Insert one of the following: [Option 1 ...] OR [Option 2 ...]])
#    where the sweep resolves the inner brackets but the outer wrapper survives (e.g. Vermont);
#  - a MALFORMED opener whose ']' is missing in the source, so it never forms a complete [...]
#    and leaks the literal directive text into prose (e.g. Nevada's unclosed '[Optional:').
# The compiler's contract is that every directive becomes a {{token}} or [[UNRESOLVED]], so a
# surviving '[<keyword>' — closed OR unclosed — is a gate failure. We therefore anchor on the
# opener and do NOT require a matching ']' (that requirement let the unclosed case slip past).
RESIDUAL_RE = re.compile(r'(?<!\[)\[(?!\[)\s*\**\s*'
                         r'(?:insert|optional|option|include\b|for\s+employers|indicate|identify|customize|define)\b', re.I)
SECTION_CHOICE_RE = re.compile(r'\{\{SECTION_CHOICE:([^}]*)\}\}')

def _line_of(text, pos):
    return text.count('\n', 0, pos) + 1

def heading_lines(text):
    return {i + 1 for i, ln in enumerate(text.splitlines()) if HEADING_RE.match(ln)}

def gate_text(text):
    """Return (ok, problems[]) for a compiled markdown string."""
    problems = []

    # (a) unresolved directives
    for m in UNRESOLVED_RE.finditer(text):
        problems.append('UNRESOLVED at L%d: %s' %
                        (_line_of(text, m.start()), text[m.start():m.start() + 70]))

    # (a2) residual raw directive brackets that never became a token or [[UNRESOLVED]]
    for m in RESIDUAL_RE.finditer(text):
        problems.append('RESIDUAL directive at L%d: %s' %
                        (_line_of(text, m.start()), m.group(0)[:70]))

    # (a3) unresolved section-level choose-one markers ([Accrual Method]/[Lump Sum Method]).
    # The compiler emits these as placeholders precisely because it will NOT auto-wrap a
    # multi-heading section; a human must confirm each section's extent + pair the alternatives.
    # Until then the draft is not registerable, so treat the marker as a gate failure.
    for m in SECTION_CHOICE_RE.finditer(text):
        problems.append('PENDING section-choice at L%d: %s (needs human section wrapping)' %
                        (_line_of(text, m.start()), m.group(1)))

    # (b)+(c) conditionals: nest with a stack, in document order, checking boundaries.
    # A conditional is BLOCK-LEVEL if its token sits alone on its line ("{{#IF_X}}" with nothing
    # else). Block-level open/close pairs are the section-level choose-one wraps and MAY span
    # headings; only INLINE conditionals (token mid-paragraph) are barred from crossing a heading
    # (that is the AL adoption-leave bug class).
    lines = text.split('\n')
    hlines = heading_lines(text)
    def _solo(pos, tok):
        return lines[text.count('\n', 0, pos)].strip() == tok
    tokens = []
    for m in OPEN_RE.finditer(text):
        tokens.append((m.start(), 'open', m.group(1), _solo(m.start(), m.group(0))))
    for m in CLOSE_RE.finditer(text):
        tokens.append((m.start(), 'close', m.group(1), _solo(m.start(), m.group(0))))
    tokens.sort(key=lambda t: t[0])

    stack = []
    for pos, kind, name, solo in tokens:
        line = _line_of(text, pos)
        if kind == 'open':
            stack.append((name, line, solo))
        else:  # close
            if not stack:
                problems.append('UNBALANCED: stray close {{/%s}} at L%d' % (name, line))
                continue
            open_name, open_line, open_solo = stack.pop()
            if open_name != name:
                problems.append('MISMATCH: {{#%s}} (L%d) closed by {{/%s}} (L%d)' %
                                (open_name, open_line, name, line))
            block_level = open_solo and solo
            crossed = sorted(h for h in hlines if open_line < h < line)
            if crossed and not block_level:
                problems.append('BOUNDARY: %s (L%d->L%d) crosses heading(s) at L%s' %
                                (name, open_line, line, crossed))
    for name, line in stack:
        problems.append('UNBALANCED: unclosed {{#%s}} opened at L%d' % (name, line))

    return (len(problems) == 0, problems)

def gate_file(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return gate_text(f.read())

# ---- sign-off / registration ------------------------------------------------
def proposal_id(p):
    return p.get('name', '<unnamed>')

def signed_off(p):
    s = p.get('signoff')
    return bool(s and s.get('final_name') and s.get('final_class') in ('cosmetic', 'substantive'))

def load_manifest(path):
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    return {'draft_version': 14, 'registered': [], 'notes': {}}

def cmd_gate(args):
    fail = 0
    for path in args.drafts:
        ok, problems = gate_file(path)
        print('%-6s %s' % ('PASS' if ok else 'FAIL', path))
        for p in problems:
            print('    ' + p)
        fail += 0 if ok else 1
    return 1 if fail else 0

def cmd_batch(args):
    drafts = sorted(glob.glob(os.path.join(args.dir, '*.md')))
    if not drafts:
        print('no drafts found in %s' % args.dir); return 1
    logs_dir = args.logs
    rows, fails = [], 0
    for d in drafts:
        ok, problems = gate_file(d)
        code = os.path.basename(d).split('-')[0]
        nflags = nvars = npend = None
        if logs_dir:
            lp = os.path.join(logs_dir, '%s-judgment-log.json' % code)
            if os.path.exists(lp):
                log = json.load(open(lp, encoding='utf-8'))
                props = log.get('proposals', [])
                nflags = sum(1 for p in props if p['kind'] == 'flag')
                nvars = sum(1 for p in props if p['kind'] == 'variable')
                npend = sum(1 for p in props if not signed_off(p))
        rows.append((code, ok, nflags, nvars, npend, problems))
        fails += 0 if ok else 1
    print('%-5s %-6s %-7s %-6s %-8s' % ('CODE', 'GATE', 'FLAGS', 'VARS', 'PENDING'))
    for code, ok, nf, nv, npd, _ in rows:
        print('%-5s %-6s %-7s %-6s %-8s' % (
            code.upper(), 'PASS' if ok else 'FAIL',
            '-' if nf is None else nf, '-' if nv is None else nv,
            '-' if npd is None else npd))
    for code, ok, *_ , problems in rows:
        if not ok:
            print('\n%s problems:' % code.upper())
            for p in problems:
                print('    ' + p)
    print('\n%d/%d gate PASS' % (len(rows) - fails, len(rows)))
    return 1 if fails else 0

def cmd_register(args):
    ok, problems = gate_file(args.draft)
    if not ok:
        print('REFUSED: %s gate FAIL' % args.code)
        for p in problems:
            print('    ' + p)
        return 1
    log = json.load(open(args.log, encoding='utf-8'))
    pending = [proposal_id(p) for p in log.get('proposals', []) if not signed_off(p)]
    if pending:
        print('REFUSED: %s has %d proposal(s) awaiting human sign-off:' % (args.code, len(pending)))
        for name in pending:
            print('    - ' + name)
        print('  (add a "signoff": {"final_name": ..., "final_class": "cosmetic|substantive", '
              '"by": ...} to each proposal in the judgment log, then re-run.)')
        return 1
    man = load_manifest(args.manifest)
    code = args.code.upper()
    if code in man['registered']:
        print('%s already registered (draft %s)' % (code, man['draft_version']))
        return 0
    man['registered'] = sorted(set(man['registered']) | {code})
    man['draft_version'] = man.get('draft_version', 14) + 1
    json.dump(man, open(args.manifest, 'w', encoding='utf-8'), indent=2)
    print('REGISTERED %s -> manifest now draft%d, %d states registered'
          % (code, man['draft_version'], len(man['registered'])))
    return 0

def main():
    ap = argparse.ArgumentParser(description='Gate + register compiled state supplements.')
    sub = ap.add_subparsers(dest='cmd', required=True)
    g = sub.add_parser('gate'); g.add_argument('drafts', nargs='+'); g.set_defaults(fn=cmd_gate)
    b = sub.add_parser('batch'); b.add_argument('dir'); b.add_argument('--logs'); b.set_defaults(fn=cmd_batch)
    r = sub.add_parser('register')
    r.add_argument('code'); r.add_argument('--draft', required=True)
    r.add_argument('--log', required=True); r.add_argument('--manifest', required=True)
    r.set_defaults(fn=cmd_register)
    a = ap.parse_args()
    sys.exit(a.fn(a))

if __name__ == '__main__':
    main()
