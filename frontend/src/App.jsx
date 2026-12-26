import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budgets from './pages/Budgets'
import Profile from './pages/Profile'

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading && !user) return <div className="min-h-screen bg-surface" />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function GuestOnly({ children }) {
  const { user } = useAuth()
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <PreferencesProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<GuestOnly><Landing /></GuestOnly>} />
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route
              path="/dashboard"
              element={
                <Protected>
                  <Layout />
                </Protected>
              }
            >
              <Route index element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
              <Route path="transactions" element={<ErrorBoundary><Transactions /></ErrorBoundary>} />
              <Route path="budgets" element={<ErrorBoundary><Budgets /></ErrorBoundary>} />
              <Route path="categories" element={<Navigate to="/dashboard/budgets" replace />} />
              <Route path="reports" element={<Navigate to="/dashboard/transactions?tab=reports" replace />} />
              <Route path="profile" element={<ErrorBoundary><Profile /></ErrorBoundary>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </PreferencesProvider>
    </BrowserRouter>
  )
}
