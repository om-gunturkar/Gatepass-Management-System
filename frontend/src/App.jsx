import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import Layout, { LINKS } from './components/Layout'
import { Loading } from './components/ui'
import Account from './pages/Account'
import AuthPage from './pages/AuthPage'
import Outside from './pages/Outside'
import Requests from './pages/Requests'
import Staff from './pages/Staff'
import StudentPass from './pages/StudentPass'
import Students from './pages/Students'
import { AuthProvider, useAuth } from './utils/auth'

const Gate = lazy(() => import('./pages/Gate'))
const Reports = lazy(() => import('./pages/Reports'))

const PAGES = {
  '/pass': StudentPass,
  '/gate': Gate,
  '/requests': Requests,
  '/outside': Outside,
  '/students': Students,
  '/reports': Reports,
  '/staff': Staff,
  '/account': Account,
}

const Pages = () => {
  const { user, loading, error, refreshUser } = useAuth()

  if (loading || error) return <Loading error={error} onRetry={refreshUser} />
  if (!user) {
    return (
      <Routes>
        <Route path="/signup" element={<AuthPage key="signup" isSignup />} />
        <Route path="/login" element={<AuthPage key="login" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  const links = LINKS[user.role]
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          {links.map(({ to }) => {
            const Page = PAGES[to]
            return <Route key={to} path={to} element={<Page />} />
          })}
          <Route path="*" element={<Navigate to={links[0].to} replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

const App = () => (
  <AuthProvider>
    <Pages />
    <ToastContainer position="top-center" autoClose={3000} hideProgressBar />
  </AuthProvider>
)

export default App
