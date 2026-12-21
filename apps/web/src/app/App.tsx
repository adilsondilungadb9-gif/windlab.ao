import { lazy, Suspense, useEffect, useState } from 'react'
import type { AuthUser } from '@windlab/shared'
import { apiRequest } from '../services/apiClient'

const AuthPage = lazy(() => import('../features/auth/AuthPage'))
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'))
const LandingPage = lazy(() => import('../features/landing/LandingPage'))

function PageLoading() {
  return <div className="auth-loading" role="status">A carregar a WindLab...</div>
}

type Route = 'landing' | 'login' | 'register' | 'app' | 'public-profile'

const PublicProfilePage = lazy(() => import('../features/profile/PublicProfilePage'))

function publicUsernameFromHash() {
  const match = window.location.hash.match(/^#\/members\/([^/?#]+)/)
  if (!match) return ''
  try { return decodeURIComponent(match[1]) } catch { return '' }
}

function currentRoute(): Route {
  if (window.location.hash.startsWith('#/app')) return 'app'
  if (publicUsernameFromHash()) return 'public-profile'
  if (window.location.hash.startsWith('#/register')) return 'register'
  if (window.location.hash.startsWith('#/login')) return 'login'
  return 'landing'
}

function App() {
  const [route, setRoute] = useState<Route>(currentRoute)
  const [publicUsername, setPublicUsername] = useState(publicUsernameFromHash)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionLoading, setSessionLoading] = useState(route === 'app')

  useEffect(() => {
    let active = true
    const syncRoute = () => {
      const nextRoute = currentRoute()
      setRoute(nextRoute)
      setPublicUsername(publicUsernameFromHash())
      if (nextRoute !== 'app') {
        setSessionLoading(false)
        return
      }

      setSessionLoading(true)
      apiRequest<{ user: AuthUser }>('/auth/me')
        .then(({ data }) => { if (active) setUser(data.user) })
        .catch(() => {
          if (!active) return
          setUser(null)
          if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').has('post')) {
            sessionStorage.setItem('windlab-return-to-post', window.location.hash)
          }
          window.location.hash = '#/login'
        })
        .finally(() => { if (active) setSessionLoading(false) })
    }

    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('popstate', syncRoute)
    syncRoute()
    return () => {
      active = false
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('popstate', syncRoute)
    }
  }, [])

  const enterCommunity = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser)
    const returnTo = sessionStorage.getItem('windlab-return-to-post')
    sessionStorage.removeItem('windlab-return-to-post')
    window.location.hash = returnTo?.startsWith('#/app?') ? returnTo : '#/app'
  }

  const logout = async () => {
    await apiRequest<null>('/auth/logout', { method: 'POST' })
    setUser(null)
    window.location.hash = '#inicio'
  }

  const refreshUser = async () => {
    const { data } = await apiRequest<{ user: AuthUser }>('/auth/me')
    setUser(data.user)
  }

  if (route === 'app') {
    if (sessionLoading) return <div className="auth-loading" role="status">A verificar a tua sessão...</div>
    if (user) return <Suspense fallback={<PageLoading />}><DashboardPage user={user} onLogout={logout} onProfileUpdated={refreshUser} /></Suspense>
    return null
  }
  if (route === 'public-profile') return <Suspense fallback={<PageLoading />}><PublicProfilePage username={publicUsername} onLogout={logout} /></Suspense>
  if (route === 'login' || route === 'register') return <Suspense fallback={<PageLoading />}><AuthPage mode={route} onAuthenticated={enterCommunity} /></Suspense>
  return <Suspense fallback={<PageLoading />}><LandingPage /></Suspense>
}

export default App
