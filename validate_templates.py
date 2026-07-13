#!/usr/bin/env python3
"""
Template Validator — run this after EVERY recompile.
====================================================

Answers one question: **can every token in this template ever be resolved?**

A token is resolvable if it is one of:
  * registered in the manifest (has a spec: default / class / derivation), OR
  * derivable (computed from headcount / states / localities / industry), OR
  * a shared cross-state token.

A token that is none of those is DEAD — no question can be asked for it, no default
applies, no rule computes it. It will sit in the output as {{...}} forever. That is
what produced 970 unresolved tokens.

This validator is the gate that makes that impossible to ship again.

Usage:
    python3 validate_templates.py render-manifest.json  templates/*.md
    # exit 0 = every token resolvable
    # exit 1 = dead tokens found (listed)
"""
import json, re, sys, glob
from collections import defaultdict

VAR  = re.compile(r'\{\{([A-Z][A-Z_0-9]*)\}\}')
OPEN = re.compile(r'\{\{#(IF_[A-Z_0-9]+)\}\}')
CLOSE = re.compile(r'\{\{/(IF_[A-Z_0-9]+)\}\}')


def registered(manifest):
    v = set(manifest['variables']) | set(manifest['shared_state_variables']) | {'COMPANY_NAME'}
    f = set(manifest['flags']) | set(manifest['shared_state_flags'])
    for sv in manifest['state_supplements'].values():
        v |= set(sv.get('variables', {}) or {})
        f |= set(sv.get('flags', {}) or {})
    # flags the renderer computes at runtime
    f |= set(manifest.get('derived_flags_compute_rules', {}))
    return v, f


def check(path, known_v, known_f):
    t = open(path, encoding='utf-8').read()
    vs = set(VAR.findall(t)) - set(OPEN.findall(t)) - set(CLOSE.findall(t))
    fs = set(OPEN.findall(t))

    dead_v = sorted(vs - known_v)
    dead_f = sorted(fs - known_f)

    # structural checks
    opens, closes = OPEN.findall(t), CLOSE.findall(t)
    from collections import Counter
    co, cc = Counter(opens), Counter(closes)
    unbalanced = {k: (co.get(k, 0), cc.get(k, 0))
                  for k in set(opens) | set(closes) if co.get(k, 0) != cc.get(k, 0)}

    # leftover raw directives (compile didn't finish).
    # Whitelist: bracketed CONTENT that is part of the approved text, not a directive.
    CONTENT_BRACKETS = ["TO BE PLACED IN EMPLOYEE'S PERSONNEL FILE"]
    raw = [x for x in re.findall(r'\\\[([^\]]{0,60})', t)
           if not any(w in x for w in CONTENT_BRACKETS)]

    return {
        'file': path, 'vars': len(vs), 'flags': len(fs),
        'dead_vars': dead_v, 'dead_flags': dead_f,
        'unbalanced': unbalanced, 'raw_directives': len(raw),
    }


if __name__ == '__main__':
    manifest = json.load(open(sys.argv[1]))
    files = []
    for a in sys.argv[2:]:
        files.extend(glob.glob(a))
    if not files:
        print("no templates given"); sys.exit(2)

    known_v, known_f = registered(manifest)
    print(f"manifest knows: {len(known_v)} variables, {len(known_f)} flags\n")

    total_dead = 0
    for path in sorted(files):
        r = check(path, known_v, known_f)
        dead = len(r['dead_vars']) + len(r['dead_flags'])
        total_dead += dead
        status = 'PASS' if (dead == 0 and not r['unbalanced'] and r['raw_directives'] == 0) else 'FAIL'
        print(f"[{status}] {r['file'].split('/')[-1]:<42} "
              f"vars={r['vars']:<4} flags={r['flags']:<4} dead={dead}")
        for v in r['dead_vars'][:6]:
            print(f"          DEAD VAR  {{{{{v}}}}}")
        if len(r['dead_vars']) > 6:
            print(f"          ... and {len(r['dead_vars'])-6} more dead variables")
        for f in r['dead_flags'][:6]:
            print(f"          DEAD FLAG {{{{#{f}}}}}")
        if len(r['dead_flags']) > 6:
            print(f"          ... and {len(r['dead_flags'])-6} more dead flags")
        if r['unbalanced']:
            print(f"          UNBALANCED: {r['unbalanced']}")
        if r['raw_directives']:
            print(f"          {r['raw_directives']} uncompiled \\[directives] remain")

    print()
    if total_dead:
        print(f"FAILED — {total_dead} tokens are UNRESOLVABLE BY CONSTRUCTION.")
        print("These can never be answered, defaulted, or derived. They WILL appear as {{...}} in output.")
        print("Fix: add rules to semantic_namer.py and recompile. Do NOT auto-generate names.")
        sys.exit(1)
    print("PASSED — every token in every template is resolvable.")
    sys.exit(0)
