// Repo layer: the ONLY place client data is read/written.
// TODO(supabase): replace exports with async functions, e.g.
//   export async function listClients() { return supabase.from('clients').select('*') }
import { clients as mockClients, consultants as mockConsultants, clientDocuments as mockDocs } from '../../../data/mock'

export const clients = mockClients
export const consultants = mockConsultants
export const clientDocuments = mockDocs

export function getClient(id) {
  return clients.find((c) => c.id === id) || null
}
