import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import Shell from './components/Shell.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import TasksPage from './pages/TasksPage.jsx'
import ManagerAnalyticsPage from './pages/ManagerAnalyticsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

/** Routing layout — JWT-gated areas live under Shell for shared navigation chrome. */

function Spinner() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-muted text-slate-600">
      <div
        className="h-8 w-8 animate-spin rounded-full border-[3px] border-border border-t-brand"
        aria-hidden
      />
      <p className="text-sm font-medium text-slate-500">Checking your session…</p>
    </div>
  )
}

function Protected({ children }) {
  const { user, bootstrapping } = useAuth()
  if (bootstrapping) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function GuestOnly({ children }) {
  const { user, bootstrapping } = useAuth()
  if (bootstrapping) return <Spinner />
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

function ManagerOnly({ children }) {
  const { user, bootstrapping } = useAuth()
  if (bootstrapping) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'manager') return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        }
      />
      <Route
        path="/"
        element={
          <Protected>
            <Shell />
          </Protected>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route
          path="manager-analytics"
          element={
            <ManagerOnly>
              <ManagerAnalyticsPage />
            </ManagerOnly>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
