import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import { Spinner } from './components/ui/Feedback'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Transactions = lazy(() => import('./pages/Transactions'))
const Budgets = lazy(() => import('./pages/Budgets'))
const Profile = lazy(() => import('./pages/Profile'))
// Hidden for college presentation (backup saved in /guidance-backup):
// const Guidance = lazy(() => import('./pages/FinancialGuidance'))

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner label="Checking your session…" /></div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner label="Checking your session…" /></div>
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <PreferencesProvider>
        <AuthProvider>
          <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Spinner label="Loading…" /></div>}>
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
                {/* Guidance & Liabilities commented out for college presentation (backup saved in /guidance-backup):
                <Route path="liabilities" element={<Navigate to="/dashboard/financial-guidance?tab=liabilities" replace />} />
                <Route path="financial-guidance" element={<ErrorBoundary><Guidance /></ErrorBoundary>} />
                */}
                <Route path="liabilities" element={<Navigate to="/dashboard" replace />} />
                <Route path="categories" element={<Navigate to="/dashboard/budgets" replace />} />
                <Route path="reports" element={<Navigate to="/dashboard/transactions?tab=reports" replace />} />
                <Route path="financial-guidance" element={<Navigate to="/dashboard" replace />} />
                <Route path="profile" element={<ErrorBoundary><Profile /></ErrorBoundary>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </PreferencesProvider>
    </BrowserRouter>
  )
}
