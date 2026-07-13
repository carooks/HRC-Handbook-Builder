"""Build a supplement registry — now with SEMANTIC CLASSIFICATION (NAMER-FIX-BRIEF).

Our upstream compiler auto-named every state-specific fill-in from directive prose,
producing ~425 tokens and ~468 flags that are NOT in render-manifest.json. The first
pass simply REGISTERED them all as required fill-ins / review decisions so the renderer
never hard-errors. That worked but overloaded the consultant with ~500 questions — many
of which are DERIVABLE from headcount and should never be asked (NAMER-FIX-BRIEF, Option A).

This generator runs the semantic namer (semantic_namer.name_directive) against the ORIGINAL
bracket directive for every token (recovered from the compiler's judgment logs, which preserve
proposal['source'] / ['condition'] / ['desc']). It then adopts the HIGH-CONFIDENCE classifications:

  * derivation set  -> COMPUTED at render time from the contract; emitted to `derivedFlags`
                       (with a structured rule) and NOT asked. Kept as a decision fallback so a
                       flag the contract can't yet decide is still answerable (never silently false).
  * exclusive_group -> a pick-one group (method / measurement families, whose group id is concrete);
                       members grouped in `exactly_one_groups`. Prevents the "Include BOTH accrual
                       AND lump-sum" contradiction the brief warns about.
  * otherwise       -> a genuine question (decision / variable), prompt improved when the namer
                       supplies a semantic name.

Directives the namer cannot classify are LEFT as today's review decisions/fills and listed in
`backlog` — that is the reviewable "add a rule" queue, not a silent dead token.

Writes: data/supplementRegistry.json
Run:   python "Intake/build_supplement_registry.py"
"""
import json, re, os, sys

ROOT = r"c:\Users\caroo\Desktop\Projects\HRC Handbook Builder"
sys.path.insert(0, ROOT)
from semantic_namer import name_directive, NamerError  # noqa: E402

DATA = os.path.join(ROOT, "handbook-builder", "frontend", "src", "modules", "handbook", "data")
MANIFEST = os.path.join(DATA, "renderManifest.json")
LOGS = os.path.join(ROOT, "handbook-builder", "handbook-builder", "logs")
OUT = os.path.join(DATA, "supplementRegistry.json")

TAG = re.compile(r"\{\{\s*([#^/]?)\s*([A-Za-z0-9_]+)\s*\}\}")
STATE_PREFIX = re.compile(r"^([A-Z]{2})_")

STATES = {
    "AL","AK","AZ","AR","CA","CO","CT","DC","DE","FL","GA","HI","IA","ID","IL",
    "IN","KS","KY","LA","MA","MD","ME","MI","MN","MO","MS","MT","NC","ND","NE",
    "NH","NJ","NM","NV","NY","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT",
    "VA","VT","WA","WI","WV","WY",
}


def load_manifest_known():
    with open(MANIFEST, encoding="utf-8") as f:
        m = json.load(f)
    kv, kf = set(), set()
    kv |= set(m.get("variables", {}))
    kv |= set(m.get("shared_state_variables", {}))
    kf |= set(m.get("flags", {}))
    kf |= set(m.get("shared_state_flags", {}))
    kf |= set(m.get("derived_flags_compute_rules", {}))
    for g in m.get("exactly_one_groups", {}).values():
        kf |= set(g.get("flags", []))
    for pol in m.get("policies", {}).values():
        kv |= set(pol.get("variables", []))
        kf |= set(pol.get("flags", []))

    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == "variables" and isinstance(v, list):
                    kv.update(v)
                elif k == "flags" and isinstance(v, list):
                    kf.update(v)
                else:
                    walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(m.get("state_supplements", {}))
    return kv, kf


def split_state(name):
    m = STATE_PREFIX.match(name)
    if m and m.group(1) in STATES:
        return m.group(1), name[3:]
    return None, name


def prettify(rest):
    words = [w for w in rest.split("_") if w]
    text = " ".join(w.capitalize() for w in words)
    text = text.replace(" E G", " e.g.").replace(" I E", " i.e.")
    return text.strip()


def scan_templates():
    toks, flags = {}, {}
    for sub in ("baseBodies", "supplements"):
        d = os.path.join(DATA, sub)
        if not os.path.isdir(d):
            continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith(".md"):
                continue
            with open(os.path.join(d, fn), encoding="utf-8") as f:
                text = f.read()
            for sig, nm in TAG.findall(text):
                (flags if sig in ("#", "^", "/") else toks).setdefault(nm, fn)
    return toks, flags


def index_directives():
    """name -> {source, condition, desc, label, state} from every judgment log."""
    idx = {}
    if not os.path.isdir(LOGS):
        return idx
    for fn in sorted(os.listdir(LOGS)):
        if not fn.endswith("-judgment-log.json"):
            continue
        with open(os.path.join(LOGS, fn), encoding="utf-8") as f:
            data = json.load(f)
        code = data.get("code") or fn.split("-")[0].upper()
        for p in data.get("proposals", []):
            name = p.get("name")
            if not name:
                continue
            keys = {name}
            if p.get("kind") == "section_choice" and not name.startswith("IF_"):
                keys.add("IF_" + name)
            for k in keys:
                idx.setdefault(k, {
                    "source": p.get("source", ""),
                    "condition": p.get("condition", ""),
                    "desc": p.get("desc", ""),
                    "label": p.get("label", ""),
                    "state": code,
                })
    return idx


def strip_brackets(s):
    s = (s or "").strip()
    s = re.sub(r"^\[+\s*", "", s)
    s = re.sub(r"\s*\]+$", "", s)
    s = re.sub(r"\*+", "", s)
    return s.strip()


def best_texts(d):
    out = []
    for k in ("condition", "desc", "source", "label"):
        v = strip_brackets(d.get(k))
        if v and v not in out:
            out.append(v)
    return out


def classify(d):
    """Return the first Token the namer produces for any of the directive's texts, else None."""
    st = d.get("state")
    for t in best_texts(d):
        try:
            return name_directive(t, state=st)
        except NamerError:
            continue
    return None


# --- map a derived namer token -> a structured rule the JS renderer can evaluate ---
def derive_rule(token, fallback_state):
    name = token.name or ""
    m = re.match(r"^IF_([A-Z]{2})_(.*)$", name)
    st = m.group(1) if m else fallback_state
    tail = m.group(2) if m else name

    if name == "IF_FMLA":
        return {"type": "fmla"}
    if name == "IF_NOT_FMLA":
        return {"type": "not_fmla"}
    if name == "IF_15_PLUS":
        return {"type": "total_ge", "n": 15}
    if name.startswith("IF_LOCALITY_"):
        return {"type": "locality", "city": name[len("IF_LOCALITY_"):]}
    if not m:
        return None

    table = {
        "50_PLUS": {"type": "state_ge", "state": st, "n": 50},
        "UNDER_50": {"type": "state_lt", "state": st, "n": 50},
        "25_PLUS": {"type": "state_ge", "state": st, "n": 25},
        "UNDER_25": {"type": "state_lt", "state": st, "n": 25},
        "10_PLUS": {"type": "state_ge", "state": st, "n": 10},
        "UNDER_20": {"type": "state_lt", "state": st, "n": 20},
        "OVER_5": {"type": "state_gt", "state": st, "n": 5},
        "TIER_1_OR_2": {"type": "wa_tier_in", "state": st, "tiers": [1, 2]},
        "TIER_3": {"type": "wa_tier_eq", "state": st, "tier": 3},
        "HEALTHCARE_PROVIDERS": {"type": "industry", "value": "healthcare"},
        "EMS_PROVIDERS": {"type": "industry", "value": "ems"},
        "MANUFACTURING_EMPLOYER": {"type": "industry", "value": "manufacturing"},
    }
    return table.get(tail)


def main():
    known_vars, known_flags = load_manifest_known()
    toks, flags = scan_templates()
    directives = index_directives()

    variables, decisions, derived_flags = {}, {}, {}
    excl = {}          # (state, group) -> [member flag names]
    backlog = []
    counts = {"derived": 0, "exclusive": 0, "asked_flag": 0, "asked_var": 0, "unclassified": 0}

    # ---- variables (fill-ins) ----
    for name, fn in sorted(toks.items()):
        if name in known_vars:
            continue
        st, rest = split_state(name)
        d = directives.get(name)
        tok = classify(d) if d else None
        if tok is not None and not tok.is_derived and not tok.exclusive_group:
            counts["asked_var"] += 1
        else:
            counts["unclassified"] += 1
            if d:
                backlog.append({"name": name, "kind": "variable", "text": (best_texts(d) or [""])[0][:100]})
        variables[name] = {
            "state": st,
            "source_file": fn,
            "prompt": prettify(rest),
            "default_class": "required",
            "type": "string",
        }

    # ---- flags ----
    method_pair = {}
    for name, fn in sorted(flags.items()):
        if name in known_flags:
            continue
        core = name[3:] if name.startswith("IF_") else name
        st, rest = split_state(core)
        d = directives.get(name)
        tok = classify(d) if d else None

        entry = {
            "state": st,
            "source_file": fn,
            "prompt": prettify(rest),
            "kind": "review",
        }
        m_opt = re.match(r"OPTION_(\d+)_", rest)
        if m_opt:
            entry["option_index"] = int(m_opt.group(1))

        if rest in ("SECTION_ACCRUAL_METHOD", "SECTION_LUMP_SUM_METHOD"):
            method_pair.setdefault(st, {})[rest] = name

        adopted = False
        if tok is not None:
            if tok.is_derived:
                rule = derive_rule(tok, st)
                if rule is not None:
                    derived_flags[name] = {
                        "semantic": tok.name,
                        "rule": rule,
                        "state": st,
                        "note": tok.derivation,
                    }
                    counts["derived"] += 1
                    adopted = True
                    entry["derived"] = True
            elif tok.exclusive_group and "{" not in (tok.exclusive_group or ""):
                base_state = st or tok.exclusive_group.split("_")[0].upper()
                gkey = (base_state, tok.exclusive_group)
                excl.setdefault(gkey, [])
                if name not in excl[gkey]:
                    excl[gkey].append(name)
                counts["exclusive"] += 1
                adopted = True
            else:
                counts["asked_flag"] += 1
        if not adopted and tok is None:
            counts["unclassified"] += 1
            if d:
                backlog.append({"name": name, "kind": "flag", "text": (best_texts(d) or [""])[0][:100]})

        decisions[name] = entry

    # ---- exactly-one groups ----
    groups = {}
    for (st, gname), members in sorted(excl.items()):
        if len(members) < 2:
            continue
        gid = re.sub(r"[^a-z0-9_]+", "_", f"{(st or 'US').lower()}_{gname.lower()}").strip("_")
        groups[gid] = {"state": st, "flags": sorted(members), "source": gname}
        for f in members:
            if f in decisions:
                decisions[f]["group"] = gid

    already_grouped = {f for g in groups.values() for f in g["flags"]}
    for st, d in method_pair.items():
        members = [d[k] for k in ("SECTION_ACCRUAL_METHOD", "SECTION_LUMP_SUM_METHOD") if k in d]
        members = [f for f in members if f not in already_grouped]
        if len(members) == 2:
            gid = f"{st.lower()}_sick_leave_method"
            groups[gid] = {"state": st, "flags": members, "source": "paid_sick_leave.accrual_method"}
            for f in members:
                decisions[f]["group"] = gid

    out = {
        "version": "2.0",
        "note": "Consultant-input layer for tokens/flags our compiler named but the manifest does "
                "not enumerate, now classified by semantic_namer (NAMER-FIX-BRIEF). derivedFlags are "
                "COMPUTED from the contract and not asked; exactly_one_groups are pick-one; the rest "
                "are questions. `backlog` lists directives the namer can't yet classify (add a rule).",
        "variables": variables,
        "decisions": decisions,
        "derivedFlags": derived_flags,
        "exactly_one_groups": groups,
        "backlog": backlog,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2, ensure_ascii=False)

    print(f"variables (fill-ins) : {len(variables)}")
    print(f"decisions (flags)    : {len(decisions)}")
    print(f"  -> derived (computed, not asked): {len(derived_flags)}")
    print(f"  -> in exactly-one groups        : {sum(len(g['flags']) for g in groups.values())}")
    print(f"exactly-one groups   : {len(groups)}")
    print(f"backlog (need a rule): {len(backlog)}")
    print("classification tally :", counts)
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
