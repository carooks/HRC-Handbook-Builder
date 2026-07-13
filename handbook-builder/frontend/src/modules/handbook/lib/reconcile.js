// Reconciles the intake form against the parsed roster and derives policy-driving
// facts (headcount, FMLA coverage). Discrepancies are surfaced for the consultant
// to resolve — e.g. the roster shows employees in a state the intake didn't list.
import { STATE_NAMES } from './states'

const HEADCOUNT_TOLERANCE = 0.1 // 10% before we flag an intake vs roster mismatch

// Build the discrepancy list + derived facts.
// intake: result of parseIntakeFile | null
// roster: result of parseRosterFile | null
export function reconcile({ intake, roster }) {
  const intakeStates = new Set(intake?.states || [])
  const rosterStates = new Set(roster?.states || [])
  const discrepancies = []

  // States the roster proves employees in, but the intake did not list.
  for (const s of rosterStates) {
    if (!intakeStates.has(s)) {
      const n = roster.byState[s]
      discrepancies.push({
        id: `roster_only_${s}`,
        kind: 'state_roster_only',
        state: s,
        title: `${STATE_NAMES[s] || s}: ${n} employee${n === 1 ? '' : 's'} on roster, not on intake`,
        detail: `The roster places ${n} employee${n === 1 ? '' : 's'} in ${s}, but the intake form didn't list ${s}. Confirm whether ${s} should be in scope.`,
        options: [
          { label: `Add ${s}`, value: 'add', tone: 'primary' },
          { label: 'Ignore', value: 'ignore' },
        ],
        recommended: 'add',
      })
    }
  }

  // States the intake listed, but the roster shows no employees for.
  if (roster) {
    for (const s of intakeStates) {
      if (!rosterStates.has(s)) {
        discrepancies.push({
          id: `intake_only_${s}`,
          kind: 'state_intake_only',
          state: s,
          title: `${STATE_NAMES[s] || s}: on intake, but no employees on roster`,
          detail: `The intake listed ${s}, but the roster has no ${s} employees. Keep ${s} in scope (e.g. planned hiring) or drop it.`,
          options: [
            { label: `Keep ${s}`, value: 'keep', tone: 'primary' },
            { label: `Remove ${s}`, value: 'remove' },
          ],
          recommended: 'keep',
        })
      }
    }
  }

  // Headcount mismatch between the intake number and the roster row count.
  const intakeCount = intake?.fields?.employee_count ?? null
  const rosterCount = roster?.total ?? null
  if (intakeCount != null && rosterCount != null && rosterCount > 0) {
    const diff = Math.abs(intakeCount - rosterCount)
    if (diff > Math.max(1, rosterCount * HEADCOUNT_TOLERANCE)) {
      discrepancies.push({
        id: 'headcount',
        kind: 'headcount',
        title: `Headcount mismatch: intake says ${intakeCount}, roster has ${rosterCount}`,
        detail: `Thresholds like FMLA (50+) depend on headcount. Choose which figure to use for policy sizing.`,
        options: [
          { label: `Use roster (${rosterCount})`, value: 'roster', tone: 'primary' },
          { label: `Use intake (${intakeCount})`, value: 'intake' },
        ],
        recommended: 'roster',
      })
    }
  }

  const headcount = rosterCount || intakeCount || null
  const facts = {
    headcount,
    fmlaCovered: (roster?.fmla?.covered) || (headcount != null && headcount >= 50),
    fmlaEligibleApprox: roster?.fmla?.eligibleApprox ?? null,
  }

  return { discrepancies, facts, intakeStates: [...intakeStates], rosterStates: [...rosterStates] }
}

// Given the base state selection and the user's resolution choices, compute the
// final in-scope state set. `resolutions` is { [discrepancyId]: chosenValue }.
export function resolveStates({ baseStates, discrepancies, resolutions }) {
  const states = new Set(baseStates)
  for (const d of discrepancies) {
    if (!d.state) continue
    const choice = resolutions[d.id] ?? d.recommended
    if (d.kind === 'state_roster_only') {
      if (choice === 'add') states.add(d.state)
      else states.delete(d.state)
    } else if (d.kind === 'state_intake_only') {
      if (choice === 'remove') states.delete(d.state)
      else states.add(d.state)
    }
  }
  return [...states]
}

// Map derived facts to policy generators that should be force-included.
// Returns [{ genKey, reason }]. Consumed by the wizard to switch policies on.
export function derivePolicyTriggers(facts) {
  const triggers = []
  if (facts?.fmlaCovered) {
    triggers.push({ genKey: 'fmla', reason: `50+ employees${facts.headcount ? ` (${facts.headcount})` : ''} — FMLA applies` })
  }
  return triggers
}

// Maps the intake form's POLICY_<slug> opt-ins to the policy-matrix keys the
// wizard toggles. Most are identical; a few matrix keys carry a suffix.
export const POLICY_KEY_MAP = {
  bereavement_leave: 'bereavement_leave_include_if_client_provides_ber',
  vacation: 'vacation_include_if_client_provides_vacation',
  business_travel_reimbursement: 'business_travel_and_reimbursement',
  floating_holidays: 'floating_holidays',
  paid_sick_leave: 'paid_sick_leave',
  personal_leave: 'personal_leave',
  on_call_pay: 'on_call_pay',
  educational_assistance_programs: 'educational_assistance_programs',
  employee_referral_program: 'employee_referral_program',
  cameras_and_video_surveillance: 'cameras_and_video_surveillance',
  employment_eligibility_and_work_authorization: 'employment_eligibility_and_work_authorization',
  performance_reviews: 'performance_reviews',
  voluntary_open_door_policy: 'voluntary_open_door_policy',
}

// Turn the intake's POLICY_* opt-ins into explicit policy choices the wizard can
// seed. These policies are opt-in on the form, so YES => include, NO => exclude.
// Returns { [matrixKey]: boolean }.
export function derivePolicyChoicesFromIntake(intake) {
  const out = {}
  const sel = intake?.policySelections
  if (!sel) return out
  for (const [slug, on] of Object.entries(sel)) {
    const key = POLICY_KEY_MAP[slug]
    if (key) out[key] = !!on
  }
  return out
}
