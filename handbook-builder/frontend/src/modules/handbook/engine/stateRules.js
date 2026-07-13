// SEED DATA ONLY — placeholder clauses so the engine runs end to end.
// PORT SLOT: replace with the full content of project/src/lib/handbook/state_rules.ts
// (the real HR IP). Shape matches the 0001_init.sql state_rules table:
//   { state, rule_code, anchor, mode: 'override'|'append'|'addendum', title, content_md }
export const stateRules = [
  {
    state: 'CA', rule_code: 'ca-paid-sick-leave', anchor: 'sick-leave', mode: 'override',
    title: 'California Paid Sick Leave (SB 616)',
    content_md: '### Paid Sick Leave (California)\n\n[SEED PLACEHOLDER — port real clause from state_rules.ts] California employees accrue paid sick leave at no less than one hour per 30 hours worked, with a minimum annual entitlement consistent with SB 616.',
  },
  {
    state: 'CA', rule_code: 'ca-meal-rest', anchor: null, mode: 'addendum',
    title: 'California Meal and Rest Periods',
    content_md: '### Meal and Rest Periods\n\n[SEED PLACEHOLDER] Non-exempt California employees are provided meal and rest periods in accordance with the applicable IWC Wage Order and Labor Code.',
  },
  {
    state: 'NY', rule_code: 'ny-sick-leave', anchor: 'sick-leave', mode: 'append',
    title: 'New York Paid Sick Leave',
    content_md: '**New York employees:** [SEED PLACEHOLDER] Sick leave is provided in accordance with New York Labor Law § 196-b based on employer size.',
  },
  {
    state: 'IL', rule_code: 'il-plawa', anchor: 'pto', mode: 'append',
    title: 'Illinois Paid Leave for All Workers Act',
    content_md: '**Illinois employees:** [SEED PLACEHOLDER] Paid leave is provided in accordance with the Illinois Paid Leave for All Workers Act.',
  },
  {
    state: 'WA', rule_code: 'wa-pfml', anchor: null, mode: 'addendum',
    title: 'Washington Paid Family and Medical Leave',
    content_md: '### Paid Family and Medical Leave (Washington)\n\n[SEED PLACEHOLDER] Washington employees may be eligible for paid family and medical leave benefits through the state PFML program.',
  },
]
