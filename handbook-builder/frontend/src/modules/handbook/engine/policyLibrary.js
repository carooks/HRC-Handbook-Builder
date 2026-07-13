// Optional policy content library keyed to the wizard's policy selections.
// PORT SLOT: replace generateContent bodies + STATE_COMPLIANCE_RULES with
// project/src/modules/handbook/policyLibrary.ts content.
export const policyLibrary = {
  remote: {
    title: 'Remote & Hybrid Work',
    generateContent: (p) => `## Remote and Hybrid Work\n\n[SEED PLACEHOLDER] ${p.company_name} supports remote and hybrid arrangements where the role allows, subject to manager approval.`,
  },
  social: {
    title: 'Social Media',
    generateContent: (p) => `## Social Media\n\n[SEED PLACEHOLDER] Employees should use good judgment on social media and must not disclose confidential ${p.company_name} or client information.`,
  },
  vehicle: {
    title: 'Company Vehicle Use',
    generateContent: () => `## Company Vehicle Use\n\n[SEED PLACEHOLDER] Employees operating company vehicles must hold a valid license and follow all safety requirements.`,
  },
  lactation: {
    title: 'Lactation Accommodation',
    generateContent: () => `## Lactation Accommodation\n\n[SEED PLACEHOLDER] Reasonable break time and a private space (not a bathroom) are provided for lactation needs.`,
  },
  holidays: {
    title: 'Holidays',
    generateContent: (p) => `## Holidays\n\n[SEED PLACEHOLDER] ${p.company_name} observes company-designated paid holidays announced annually.`,
  },
  fmla: {
    title: 'Family & Medical Leave',
    generateContent: () => `## Family and Medical Leave\n\n[SEED PLACEHOLDER] Eligible employees may take job-protected leave under the FMLA and applicable state family leave laws.`,
  },
}

export const STATE_COMPLIANCE_RULES = [
  { state: 'CA', policyKey: 'sick', severity: 'high', alert: 'CA: SB 616 requires at least 40 hours / 5 days of paid sick leave per year.' },
  { state: 'CA', policyKey: 'fmla', severity: 'medium', alert: 'CA: CFRA and PDL apply alongside FMLA — include both in leave policies.' },
  { state: 'WA', policyKey: 'fmla', severity: 'medium', alert: 'WA: Include WA PFML program notice in leave policies.' },
  { state: 'IL', policyKey: 'pto', severity: 'high', alert: 'IL: Paid Leave for All Workers Act mandates 40 hours of paid leave usable for any reason.' },
  { state: 'NY', policyKey: 'sick', severity: 'medium', alert: 'NY: Paid sick leave entitlement varies by employer size (Labor Law § 196-b).' },
]

export function getComplianceAlerts(states, policyKeys = null) {
  return STATE_COMPLIANCE_RULES.filter(
    (r) => states.includes(r.state) && (policyKeys === null || policyKeys.includes(r.policyKey))
  )
}
