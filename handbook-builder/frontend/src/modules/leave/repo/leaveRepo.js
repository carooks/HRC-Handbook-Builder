// Repo layer for leave cases. TODO(supabase): leave_cases table (future module migration)
import { leaveCases as mockCases } from '../../../data/mock'

export const leaveCases = mockCases

// Roll a client's leave cases up into a single summary (open/urgent/closed
// counts + the cases themselves), so client-scoped views don't each re-derive it.
export function leaveRollupForClient(clientName) {
  const cases = leaveCases.filter((c) => c.client === clientName)
  const open = cases.filter((c) => c.status !== 'Closed')
  const urgent = open.filter((c) => c.deadlineUrgent)
  return {
    cases,
    total: cases.length,
    open: open.length,
    urgent: urgent.length,
    closed: cases.length - open.length,
  }
}
