import { Outlet, Link, useLocation } from 'react-router-dom'
import { UserButton, useUser } from '@clerk/clerk-react'
import { useEffect } from 'react'
import { useApi } from '../lib/hooks'

export default function Layout() {
  const { user } = useUser()
  const location = useLocation()
  const api = useApi()

  // Sync user on first load
  useEffect(() => {
    if (user) {
      api.post('/api/users/sync', {
        username: user.username || user.primaryEmailAddress?.emailAddress?.split('@')[0] || 'user',
        display_name: user.fullName || user.firstName || 'Anonymous',
        avatar_url: user.imageUrl,
      }).catch(() => {}) // Ignore if already synced
    }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-pink-400 border-b-2 border-pink-400'
      : 'text-gray-400 hover:text-gray-200'

  return (
    <div className="min-h-screen">
      <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-red-500 bg-clip-text text-transparent">
              NEMESIS
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <Link to="/" className={`pb-0.5 text-sm font-medium transition ${isActive('/')}`}>
              Dashboard
            </Link>
            <Link
              to="/profile"
              className={`pb-0.5 text-sm font-medium transition ${isActive('/profile')}`}
            >
              Profile
            </Link>
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
