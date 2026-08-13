import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AuthForm from './components/AuthForm'
import Layout from './components/Layout'
import Ledger from './pages/Ledger'
import Dashboard from './pages/Dashboard'

/**
 * Root of the app. While the session loads, show nothing; unauthenticated
 * users get the auth form; authenticated users get the routed shell.
 */
export default function App() {
  const { session, loading } = useAuth()

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-muted">Loading…</div>
  }

  if (!session) {
    return <AuthForm />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Ledger />} />
          <Route path="dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
