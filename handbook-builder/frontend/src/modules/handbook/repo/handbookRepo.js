// Repo layer for handbooks. TODO(supabase): handbooks / handbook_sections /
// handbook_templates / handbook_exports tables per supabase/migrations/0001_init.sql
import { handbooks as mockHandbooks } from '../../../data/mock'

// Seed pipeline items shown in the kanban. Real generated drafts (below) are
// layered on top of these and are fully interactive.
export const handbooks = mockHandbooks

// ---------------------------------------------------------------------------
// Persistent draft store (localStorage-backed, multi-draft).
// A draft holds both the rendered output (md, summary, alerts) and the wizard
// `config` needed to resume/continue editing it later.
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'hrc:handbook-drafts'

function loadAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

let drafts = loadAll()

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts))
  } catch {
    // Storage unavailable or quota exceeded (a full national draft can be large).
    // Keep the in-memory copy so the current session still works.
  }
}

function makeId() {
  return 'dft-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

// Most-recently-updated first.
export function listDrafts() {
  return [...drafts].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
}

// getDraft(id) → that draft. getDraft() → the most recent draft (back-compat
// for the "/handbooks/preview" route that shows whatever was just generated).
export function getDraft(id) {
  if (!id) return listDrafts()[0] || null
  return drafts.find((d) => d.id === id) || null
}

// Upsert. Returns the stored draft (with its id).
export function saveDraft(draft) {
  const now = new Date().toISOString()
  const id = draft.id || makeId()
  const existing = drafts.find((d) => d.id === id)
  const merged = {
    status: 'Drafting',
    progress: 60,
    ...existing,
    ...draft,
    id,
    createdAt: existing?.createdAt || draft.createdAt || now,
    updatedAt: now,
  }
  drafts = [merged, ...drafts.filter((d) => d.id !== id)]
  persist()
  return merged
}

export function deleteDraft(id) {
  drafts = drafts.filter((d) => d.id !== id)
  persist()
}
