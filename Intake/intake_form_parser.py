#!/usr/bin/env python3
"""Parser for the CLIENT version (no visible key column).
Keys are embedded as hidden [[KEY]] runs inside the question cell.
Falls back to the 3-column format automatically, so ONE parser handles both forms.
"""
import sys, json, re
from docx import Document
from docx.oxml.ns import qn

DENYLIST={"","n/a","na","click or tap here to enter text.","mm/dd/yyyy","name@company.com"}
DENY_PATTERNS=[r'^\(?555\)?[\s\-]', r'@example\.com$']
def is_empty(v):
    s=(v or "").strip()
    if s.lower() in DENYLIST: return True
    return any(re.search(p,s,re.I) for p in DENY_PATTERNS)

def cell_hidden_key(cell):
    """Extract [[KEY]] from hidden runs in a cell."""
    txt="".join(n.text or "" for n in cell._tc.iter(qn('w:t')))
    m=re.search(r'\[\[([A-Z][A-Za-z0-9_]{2,})\]\]', txt)
    return m.group(1) if m else None

def visible_text(cell):
    """Text excluding hidden [[KEY]] markers."""
    return re.sub(r'\[\[[A-Za-z0-9_]+\]\]','',cell.text).strip()

def parse(path):
    doc=Document(path); fields={}
    for tbl in doc.tables:
        ncols=len(tbl.columns)
        if ncols==3 and tbl.rows[0].cells[0].text.strip().upper().startswith("FIELD KEY"):
            # INTERNAL format: visible key column
            for row in tbl.rows[1:]:
                k=row.cells[0].text.strip(); a=row.cells[2].text.strip()
                if re.match(r'^[A-Z][A-Za-z0-9_]{2,}$',k):
                    fields[k]=None if is_empty(a) else a
        elif ncols==2:
            # CLIENT format: hidden key inside question cell, answer in col 2
            for row in tbl.rows:
                k=cell_hidden_key(row.cells[0])
                if not k: continue
                a=visible_text(row.cells[1])
                fields[k]=None if is_empty(a) else a
    return fields

def to_contract(f):
    """Map raw form keys -> Intake Contract shape. Unfilled = None (NOT false)."""
    def num(k):
        v=f.get(k)
        if v is None: return None
        m=re.search(r'-?\d+', v.replace(',',''))
        return int(m.group()) if m else None
    def yesno(k):
        v=f.get(k)
        if v is None: return None            # CRITICAL: unanswered != False
        return v.strip().upper().startswith('Y')

    states=[s.strip().upper() for s in (f.get("OPERATING_STATES") or "").split(',') if s.strip()]
    locs=[]
    for chunk in re.split(r'[;\n]', f.get("WORK_LOCALITIES") or ""):
        if ':' in chunk:
            st,city=chunk.split(':',1)
            locs.append({"state":st.strip().upper(),"city":city.strip()})

    c={
      "contract_version":"1.0",
      "source":"intake_form_v2",
      "client":{
        "name": f.get("COMPANY_NAME"),
        "effective_date": f.get("EFFECTIVE_DATE"),
        "operating_states": states,
        "work_localities": locs,
        "headcount":{"full_time":num("HEADCOUNT_FULL_TIME"),"part_time":num("HEADCOUNT_PART_TIME"),
                     "temporary":num("HEADCOUNT_TEMPORARY"),"total":num("HEADCOUNT_TOTAL")},
        "headcount_by_state":{s:num(f"HEADCOUNT_BY_STATE_{s}") for s in ("CA","WA","AK") if f.get(f"HEADCOUNT_BY_STATE_{s}")},
        "federal_contractor": yesno("FEDERAL_CONTRACTOR"),
        "has_cdl_drivers": yesno("HAS_CDL_DRIVERS"),
        "has_commission_employees": yesno("HAS_COMMISSION_EMPLOYEES"),
        "industry":{"healthcare":yesno("INDUSTRY_HEALTHCARE"),"ems":yesno("INDUSTRY_EMS"),
                    "manufacturing":yesno("INDUSTRY_MANUFACTURING")},
        "terminology":{"entity_term":f.get("ENTITY_TERM"),"staff_title":f.get("EMPLOYEE_TERM"),
                       "customer_title":f.get("CUSTOMER_TERM")},
      },
      "business_conditions":{
        "background_checks": yesno("HAS_BACKGROUND_CHECKS"),
        "drive_for_business": yesno("EMPLOYEES_DRIVE_FOR_BUSINESS"),
        "on_call_workers": yesno("HAS_ONCALL_WORKERS"),
      },
      "variable_map":{k:v for k,v in f.items() if v is not None and not k.startswith(("POLICY_","ACK_","CONTACT_","HEADCOUNT_"))},
      "policy_selections":{k[7:]:(v or "").upper().startswith("Y") for k,v in f.items() if k.startswith("POLICY_")},
      "acknowledgements":{k:f.get(k) for k in f if k.startswith("ACK_")},
      "contacts_raw":{k:f.get(k) for k in f if k.startswith("CONTACT_")},
      "_unanswered":[k for k,v in f.items() if v is None],
    }
    return c


def validate(c, f):
    """Deterministic checks — the gate that stops a lazy form from becoming a bad handbook."""
    errs=[]; warns=[]
    hc=c["client"]["headcount"]
    if None in (hc["full_time"],hc["part_time"],hc["temporary"],hc["total"]):
        errs.append("Headcount incomplete — all four numbers required.")
    elif hc["full_time"]+hc["part_time"]+hc["temporary"] != hc["total"]:
        errs.append(f"Headcount does not add up: {hc['full_time']}+{hc['part_time']}+{hc['temporary']} != {hc['total']}")
    total=hc["total"] or 0
    # threshold consequences
    if total>=50: warns.append("50+ employees: FMLA is REQUIRED and will be force-included. FMLA_MEASUREMENT must be answered.")
    if total>=15: warns.append("15+ employees: EEO/ADA/pregnancy/religious accommodation policies are mandatory.")
    if 45<=total<=55 or 13<=total<=17 or 23<=total<=27:
        warns.append(f"Headcount {total} is NEAR a legal threshold — confirm seasonality and 12-month hiring plans.")
    # FT/PT sanity
    ft,pt=f.get("FT_HOURS"),f.get("PT_HOURS")
    try:
        if ft and pt and int(re.search(r'\d+',pt).group())>=int(re.search(r'\d+',ft).group())+0 and int(re.search(r'\d+',pt).group())>int(re.search(r'\d+',ft).group())-1:
            if int(re.search(r'\d+',pt).group())>=int(re.search(r'\d+',ft).group()):
                errs.append(f"PT_HOURS ({pt}) must be LESS than FT_HOURS ({ft}) — otherwise employees fall in both categories.")
    except Exception: pass
    # locality requirements
    st=set(c["client"]["operating_states"])
    for s in ("CA","WA","AK"):
        if s in st and not c["client"]["headcount_by_state"].get(s):
            errs.append(f"{s} is an operating state but HEADCOUNT_BY_STATE_{s} is blank — required to select the correct sick-leave rules.")
    if ("CA" in st or "WA" in st) and not c["client"]["work_localities"]:
        errs.append("CA/WA in scope but WORK_LOCALITIES blank — city ordinances (Seattle, LA, SF...) cannot be applied.")
    # CA vacation payout conflict
    if "CA" in st and (f.get("VACATION_PAYOUT") or "").upper().startswith("N"):
        errs.append("VACATION_PAYOUT=NO conflicts with California law, which REQUIRES payout of accrued vacation.")
    # federal contractor + marijuana-protective state
    if c["client"]["federal_contractor"] and st & {"CA","NY","NJ","CT","NV","IL","WA"}:
        warns.append("Federal contractor + marijuana-protective state: drug-free workplace conflict — consultant review required.")
    # unanswered substantive
    SUBSTANTIVE={"FT_HOURS","PT_HOURS","ABANDONMENT_DAYS","BEREAVEMENT_DAYS","SICK_ACCRUAL_METHOD",
      "SICK_FRONT_LOAD_DAYS","SICK_ACCRUAL_DAYS_PER_MONTH","SICK_ACCRUAL_ANNUAL_CAP","VACATION_TIERS",
      "VACATION_PAYOUT","HOLIDAY_LIST","PAY_FREQUENCY","PAY_DAYS","FMLA_MEASUREMENT","PERSONAL_LEAVE_DAYS",
      "FEDERAL_CONTRACTOR","EDU_REIMBURSEMENT_MAX","REFERRAL_BONUS_AMOUNT"}
    missing=[k for k in SUBSTANTIVE if f.get(k) is None]
    if missing: warns.append("DECISION REQUIRED fields left blank (will be raised with the client, never guessed): "+", ".join(sorted(missing)))
    # required
    REQUIRED={"COMPANY_NAME","EFFECTIVE_DATE","HEADCOUNT_TOTAL","OPERATING_STATES"}
    for k in REQUIRED:
        if f.get(k) is None: errs.append(f"REQUIRED field blank: {k}")
    return errs,warns


if __name__=="__main__":
    f=parse(sys.argv[1])
    c=to_contract(f)
    errs,warns=validate(c,f)
    print(json.dumps({"fields_found":len(f),"answered":sum(1 for v in f.values() if v is not None)},indent=1))
    print("\n=== ERRORS (block assembly) ===")
    for e in errs: print("  x",e)
    print("\n=== WARNINGS (raise with client) ===")
    for w in warns: print("  !",w)
    c["validation"]={"errors":errs,"warnings":warns,"valid":len(errs)==0}
    if len(sys.argv)>2:
        json.dump(c,open(sys.argv[2],'w'),indent=1); print("\nwrote",sys.argv[2])
