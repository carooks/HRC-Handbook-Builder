#!/usr/bin/env python3
"""
Semantic Namer  —  drop-in replacement for the auto-namer.
=========================================================

THE BUG THIS FIXES
------------------
The current compiler names tokens by truncating the directive's prose:

    [insert name/contact details for appropriate company representative or department]
        -> {{CA_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT}}      (unresolvable, unreadable)

    [insert number up to 10]
        -> {{AK_NUMBER_UP_10}}                                       (unresolvable, unreadable)

    [Insert for Tier One or Tier Two Employers only: ...]
        -> {{#IF_WA_TIER_ONE_TIER_TWO_EMPLOYERS}}                    (asked as a question — but it is
                                                                      DERIVABLE from headcount!)

Consequences, all from this one bug:
  * 183 tokens have no manifest entry -> unresolvable by construction -> 970 {{...}} in the output
  * Question labels are unreadable prose fragments
  * Headcount-derived conditions get ASKED instead of COMPUTED (the ~500-question problem)

THE FIX
-------
Name tokens SEMANTICALLY and CLASSIFY them at compile time. Every directive resolves to:

    (token_name, kind, default_class, derivation)

    kind         : 'variable' | 'flag'
    default_class: 'cosmetic' (safe silent default) | 'substantive' (must be decided)
                   | 'required' (blank blocks approval)
    derivation   : None if the user must answer, else the rule that COMPUTES it

HARD RULE
---------
If a directive does not match any rule, this namer RAISES. It never invents a name.
An unclassified directive is a BUILD error — the rule table needs a new entry, reviewed by a
human. Auto-generating a name is exactly how 183 dead tokens got into production.

USAGE
-----
    from semantic_namer import name_directive, NamerError

    tok = name_directive("insert number up to 10", state="AK")
    # -> Token(name='AK_VERIFICATION_THRESHOLD_DAYS', kind='variable',
    #          default_class='substantive', derivation=None, constraint='<= 10')
"""
import re
from dataclasses import dataclass
from typing import Optional


class NamerError(Exception):
    """Unclassified directive. Add a rule — do NOT auto-generate a name."""


@dataclass
class Token:
    name: str
    kind: str                       # 'variable' | 'flag'
    default_class: Optional[str] = None
    derivation: Optional[str] = None   # if set, this is COMPUTED — never asked
    constraint: Optional[str] = None
    exclusive_group: Optional[str] = None
    note: str = ""

    @property
    def is_derived(self):
        return self.derivation is not None


# --------------------------------------------------------------------------
# normalize: strip markdown bold, collapse whitespace, drop the leading verb
# --------------------------------------------------------------------------
def normalize(d: str) -> str:
    s = re.sub(r'\*+', ' ', d)
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+:', ':', s)
    return s.lower()


# ==========================================================================
# RULE TABLE 1 — SHARED tokens (identical across every state; define ONCE)
# ==========================================================================
SHARED = [
    (r'^insert company name$',
     Token('COMPANY_NAME', 'variable', 'required')),

    (r'^insert appropriate company representative',
     Token('ATWILL_ALTER_AUTHORITY', 'variable', 'cosmetic',
           note='Who may alter at-will status; appears in every state preamble')),

    # the single most common directive in the whole corpus
    (r'(or )?insert name/?contact (details|information)|^or insert name of appropriate',
     Token('HR_CONTACT_OVERRIDE', 'variable', 'cosmetic',
           note='Optional dept/rep override; gated by IF_HR_CONTACT_OVERRIDE')),

    (r'commercial (motor vehicle|driver)|cdl',
     Token('IF_CDL_DRIVERS', 'flag', derivation=None,
           note='ONE intake question feeds every state')),
]

# ==========================================================================
# RULE TABLE 2 — DERIVED conditions. These must NEVER become questions.
#   This table alone removes ~150 of the ~500 questions.
# ==========================================================================
DERIVED = [
    # federal FMLA thresholds
    (r'(covered (by |under )?(the )?(fed(eral)?[- ])?(family|fmla)|fed[- ]fmla|fmla[- ]covered|workforce.*fmla eligible)',
     Token('IF_FMLA', 'flag', derivation='client.headcount.total >= 50')),
    (r'not covered (by |under )?(the )?fed',
     Token('IF_NOT_FMLA', 'flag', derivation='client.headcount.total < 50')),

    # generic headcount thresholds -> map to the national derived flags
    (r'\b50 or more employees\b|^50 more$|^50$',
     Token('IF_{ST}_50_PLUS', 'flag', derivation='headcount_by_state.{ST} >= 50 (or total if national)')),
    (r'fewer than 50\b|^fewer 50$',
     Token('IF_{ST}_UNDER_50', 'flag', derivation='headcount_by_state.{ST} < 50')),
    (r'\b15 or more\b',
     Token('IF_15_PLUS', 'flag', derivation='client.headcount.total >= 15')),

    # per-state size thresholds (state prefix applied by caller)
    (r'tier (one|1)( or tier (two|2))? employers',
     Token('IF_{ST}_TIER_1_OR_2', 'flag',
           derivation='wa_tier(headcount_by_state.{ST}) in (1,2)  # T1<=49, T2 50-249')),
    (r'tier (three|3) employers',
     Token('IF_{ST}_TIER_3', 'flag',
           derivation='wa_tier(headcount_by_state.{ST}) == 3  # T3 >= 250')),
    (r'(with )?(fewer than |less than )?25 (or fewer|or less)',
     Token('IF_{ST}_UNDER_25', 'flag', derivation='headcount_by_state.{ST} < 25')),
    (r'(with )?25 (or )?more',
     Token('IF_{ST}_25_PLUS', 'flag', derivation='headcount_by_state.{ST} >= 25')),
    (r'(with )?50 (or )?more (employees )?in (washington|{ST})',
     Token('IF_{ST}_50_PLUS', 'flag', derivation='headcount_by_state.{ST} >= 50')),
    (r'(employer )?has 10 (or )?more',
     Token('IF_{ST}_10_PLUS', 'flag', derivation='headcount_by_state.{ST} >= 10')),
    (r'(employer )?has 20 (or fewer|or less)',
     Token('IF_{ST}_UNDER_20', 'flag', derivation='headcount_by_state.{ST} < 20')),
    (r'(more than )?five (or fewer|employees)',
     Token('IF_{ST}_OVER_5', 'flag', derivation='headcount_by_state.{ST} > 5')),

    # industry — asked ONCE at intake, derived per-state thereafter
    (r'health ?care (providers|employers)',
     Token('IF_{ST}_HEALTHCARE_PROVIDERS', 'flag', derivation='client.industry.healthcare')),
    (r'emergency medical services',
     Token('IF_{ST}_EMS_PROVIDERS', 'flag', derivation='client.industry.ems')),
    (r'manufacturing employers',
     Token('IF_{ST}_MANUFACTURING_EMPLOYER', 'flag', derivation='client.industry.manufacturing')),

    # locality — derived from work_localities, never a checkbox
    (r'^(seattle|tacoma|seatac|los angeles|san francisco|oakland|berkeley|santa monica|'
     r'emeryville|west hollywood|san diego|long beach|chicago|minneapolis|st paul|'
     r'bloomington|new york city|philadelphia|pittsburgh)$',
     Token('IF_LOCALITY_{CITY}', 'flag',
           derivation='"{ST}:{City}" in client.work_localities')),
]

# ==========================================================================
# RULE TABLE 3 — ASKED variables (the user genuinely must answer these)
# ==========================================================================
ASKED_VARS = [
    (r'insert (a )?number up to (\d+)(th)?',
     Token('{ST}_VERIFICATION_THRESHOLD_DAYS', 'variable', 'substantive',
           constraint='<= {N}')),
    (r'insert the timekeeping system',
     Token('{ST}_TIMEKEEPING_SYSTEM', 'variable', 'cosmetic')),
    (r'insert (the )?increment of time used in the (company\'?s )?payroll',
     Token('{ST}_PAYROLL_INCREMENT', 'variable', 'cosmetic', constraint='<= 1 hour')),
    (r'insert (the )?increment of time used in the timekeeping',
     Token('{ST}_TIMEKEEPING_INCREMENT', 'variable', 'cosmetic')),
    (r'insert reasonable procedures? for providing written notice',
     Token('{ST}_WRITTEN_NOTICE_PROCEDURE', 'variable', 'cosmetic')),
    (r'insert reasonable procedures? for providing notice',
     Token('{ST}_NOTICE_PROCEDURE', 'variable', 'cosmetic')),
    (r'insert method by which review is available',
     Token('{ST}_HOURS_REVIEW_METHOD', 'variable', 'cosmetic',
           note='default: including employee paystubs')),
    (r'insert definition if anything other than a calendar year',
     Token('{ST}_BENEFIT_YEAR_DEFINITION', 'variable', 'cosmetic')),
    (r'insert method of (notification|contact|communication)',
     Token('{ST}_CONTACT_METHOD', 'variable', 'cosmetic')),
    (r'insert the (shortest|smallest) increment',
     Token('{ST}_LEAVE_INCREMENT', 'variable', 'substantive')),
]

# ==========================================================================
# RULE TABLE 4 — ASKED flags (genuine yes/no the user must answer)
# ==========================================================================
ASKED_FLAGS = [
    (r'cannot use (paid |sick |sick and safe )?leave until',
     Token('IF_{ST}_SICK_WAITING_PERIOD', 'flag')),
    (r'according to.*timekeeping policies',
     Token('IF_{ST}_TIMEKEEPING_RECORD', 'flag')),
    (r'make (a )?reasonable effort to schedule',
     Token('IF_{ST}_SICK_SCHEDULING_NOTICE', 'flag')),
    (r'using (a )?benefit year other than an anniversary',
     Token('IF_{ST}_NONANNIVERSARY_BENEFIT_YEAR', 'flag')),
    (r'designated smoking areas|except.*designated.*smoking',
     Token('IF_{ST}_SMOKING_AREAS', 'flag')),
    (r'nonexempt.*record.*meal',
     Token('IF_{ST}_NONEXEMPT_RECORD_MEAL_BREAKS', 'flag')),
    (r'offers? short[- ]term disability',
     Token('IF_{ST}_OFFERS_STD', 'flag')),
    (r'(use|using) (on[- ])?call shifts',
     Token('IF_{ST}_ONCALL_SHIFTS', 'flag')),
]

# ==========================================================================
# RULE TABLE 5 — EXCLUSIVE GROUPS. Never independent toggles.
# ==========================================================================
EXCLUSIVE = [
    (r'(section )?accrual method',
     Token('IF_{ST}_SICK_ACCRUAL', 'flag', exclusive_group='{ST}_sick_method')),
    (r'(section )?lump sum method',
     Token('IF_{ST}_SICK_LUMP_SUM', 'flag', exclusive_group='{ST}_sick_method')),
    (r'using (the )?calendar year method',
     Token('IF_{ST}_MEASUREMENT_CALENDAR', 'flag', exclusive_group='{ST}_measurement')),
    (r'using (the )?fixed year method',
     Token('IF_{ST}_MEASUREMENT_FIXED', 'flag', exclusive_group='{ST}_measurement')),
    (r'using (the )?rolling backward method',
     Token('IF_{ST}_MEASUREMENT_ROLLING_BACK', 'flag', exclusive_group='{ST}_measurement')),
    (r'using (the )?rolling forward method',
     Token('IF_{ST}_MEASUREMENT_ROLLING_FWD', 'flag', exclusive_group='{ST}_measurement')),
    # Option N -> exactly-one group. Group id must be assigned by the CALLER from
    # document position (a new group starts at each "Option 1").
    (r'^option (\d+)\b',
     Token('IF_{ST}_OPTION_{GROUP}_{N}', 'flag', exclusive_group='{ST}_option_{GROUP}')),
]


ALL_TABLES = [
    ('shared',    SHARED),
    ('derived',   DERIVED),
    ('exclusive', EXCLUSIVE),
    ('asked_var', ASKED_VARS),
    ('asked_flag', ASKED_FLAGS),
]


def name_directive(directive: str, state: str = None, option_group: int = None) -> Token:
    """Map a bracket directive to a semantic Token. Raises NamerError if unclassified."""
    s = normalize(directive)
    # strip only the OPTIONAL/INCLUDE wrapper verbs — 'insert' is meaningful to the rules
    s = re.sub(r'^(optional alternative|optional|include if applicable|include)\s*[:,-]?\s*', '', s)

    for table_name, table in ALL_TABLES:
        for pattern, proto in table:
            m = re.search(pattern, s)
            if not m:
                continue
            t = Token(**{**proto.__dict__})
            st = (state or 'NAT').upper()

            def fill(x):
                if not x:
                    return x
                x = x.replace('{ST}', st)
                if m.groups():
                    nums = [g for g in m.groups() if g and g.isdigit()]
                    if nums:
                        x = x.replace('{N}', nums[0])
                if option_group is not None:
                    x = x.replace('{GROUP}', f'G{option_group}')
                if '{CITY}' in x:
                    x = x.replace('{CITY}', re.sub(r'\W+', '_', m.group(0)).upper())
                    x = x.replace('{City}', m.group(0).title())
                return x

            t.name = fill(t.name)
            t.derivation = fill(t.derivation)
            t.constraint = fill(t.constraint)
            t.exclusive_group = fill(t.exclusive_group)
            # shared tokens are never state-prefixed
            if table_name == 'shared':
                t.name = proto.name
            return t

    raise NamerError(
        f"UNCLASSIFIED DIRECTIVE — refusing to auto-generate a name.\n"
        f"  directive: {directive[:120]!r}\n"
        f"  state    : {state}\n"
        f"  Add a rule to semantic_namer.py. Auto-naming is what produced 183 dead tokens."
    )


if __name__ == '__main__':
    # The exact directives that produced the broken tokens.
    cases = [
        ("insert number up to 10",                                       "AK"),
        ("insert name/contact details for appropriate company representative or department", "CA"),
        ("Insert for Tier One or Tier Two Employers only:",              "WA"),
        ("insert the timekeeping system",                                "CA"),
        ("Insert for employers with 50 or more employees:",              "CA"),
        ("Insert for employers that employ health care providers:",      "CA"),
        ("Section Accrual Method",                                       "AK"),
        ("Section Lump Sum Method",                                      "AK"),
        ("Los Angeles",                                                  "CA"),
        ("insert Company Name",                                          None),
    ]
    print(f"{'DIRECTIVE':<58}{'TOKEN':<36}{'KIND':<9}{'ASKED?'}")
    print('-' * 118)
    for d, st in cases:
        t = name_directive(d, state=st)
        asked = 'DERIVED' if t.is_derived else ('pick-one' if t.exclusive_group else 'asked')
        print(f"{d[:56]:<58}{t.name:<36}{t.kind:<9}{asked}")
