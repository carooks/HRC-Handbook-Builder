import { Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './modules/dashboard/pages/Dashboard'
import ClientsList from './modules/clients/pages/ClientsList'
import ClientDetail from './modules/clients/pages/ClientDetail'
import Handbooks from './modules/handbook/pages/Handbooks'
import HandbookWizard from './modules/handbook/pages/HandbookWizard'
import HandbookPreview from './modules/handbook/pages/HandbookPreview'
import HandbookEditor from './modules/handbook/pages/HandbookEditor'
import LeaveCases from './modules/leave/pages/LeaveCases'

// Legacy page-id navigation used by Dashboard's onNavigate.
const pagePaths = {
  dashboard: '/',
  clients: '/clients',
  handbooks: '/handbooks',
  wizard: '/handbooks/new',
  preview: '/handbooks/preview',
  leave: '/leave',
}

function DashboardRoute() {
  const navigate = useNavigate()
  return <Dashboard onNavigate={(page) => navigate(pagePaths[page] ?? '/')} />
}

function ClientsRoute() {
  const navigate = useNavigate()
  return (
    <ClientsList
      onSelectClient={(id) => navigate(`/clients/${id}`)}
      onNewHandbook={() => navigate('/handbooks/new')}
    />
  )
}

function ClientDetailRoute() {
  const navigate = useNavigate()
  const { clientId } = useParams()
  return (
    <ClientDetail
      clientId={clientId}
      onBack={() => navigate('/clients')}
      onNewHandbook={() => navigate('/handbooks/new')}
    />
  )
}

function HandbooksRoute() {
  const navigate = useNavigate()
  return (
    <Handbooks
      onNewHandbook={() => navigate('/handbooks/new')}
      onOpenDraft={(id) => navigate(`/handbooks/${id}`)}
      onEditDraft={(id) => navigate(`/handbooks/${id}/edit`)}
    />
  )
}

function WizardRoute() {
  const navigate = useNavigate()
  const { draftId } = useParams()
  return (
    <HandbookWizard
      key={draftId || 'new'}
      draftId={draftId}
      onCancel={() => navigate('/handbooks')}
      onComplete={(id) => navigate(id ? `/handbooks/${id}` : '/handbooks/preview')}
    />
  )
}

function PreviewRoute() {
  const navigate = useNavigate()
  const { draftId } = useParams()
  return (
    <HandbookPreview
      draftId={draftId}
      onBack={() => navigate('/handbooks')}
      onEdit={(id) => navigate(`/handbooks/${id}/edit`)}
      onEditPolicies={(id) => navigate(`/handbooks/${id}/editor`)}
      onDeleted={() => navigate('/handbooks')}
    />
  )
}

function EditorRoute() {
  const navigate = useNavigate()
  const { draftId } = useParams()
  return (
    <HandbookEditor
      key={draftId}
      draftId={draftId}
      onBack={() => navigate('/handbooks')}
      onResolve={(id) => navigate(`/handbooks/${id}/edit`)}
    />
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardRoute />} />
        <Route path="/clients" element={<ClientsRoute />} />
        <Route path="/clients/:clientId" element={<ClientDetailRoute />} />
        <Route path="/handbooks" element={<HandbooksRoute />} />
        <Route path="/handbooks/new" element={<WizardRoute />} />
        <Route path="/handbooks/preview" element={<PreviewRoute />} />
        <Route path="/handbooks/:draftId" element={<PreviewRoute />} />
        <Route path="/handbooks/:draftId/edit" element={<WizardRoute />} />
        <Route path="/handbooks/:draftId/editor" element={<EditorRoute />} />
        <Route path="/leave" element={<LeaveCases />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
