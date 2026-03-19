import { useApi } from '../lib/hooks'
import type { UserProfile, RivalrySummary } from '../lib/types'
import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'

export default function Profile() {
  const { id } = useParams<{ id?: string }>()
  const { user: clerkUser } = useUser()
  const api = useApi()

  const isOwnProfile = !id || id === clerkUser?.id

  const profileQuery = useQuery<UserProfile>({
    queryKey: ['user', isOwnProfile ? 'me' : id],
    queryFn: () =>
      isOwnProfile
        ? api.get<UserProfile>('/api/users/me')
        : api.get<UserProfile>(`/api/users/${id}`),
  })

  const rivalriesQuery = useQuery<RivalrySummary[]>({
    queryKey: ['rivalries'],
    queryFn: () => api.get<RivalrySummary[]>('/api/rivalries'),
  })

  const profile = profileQuery.data
  const rivalries = rivalriesQuery.data ?? []

  const avatarUrl = isOwnProfile
    ? (clerkUser?.imageUrl ?? profile?.avatar_url)
    : profile?.avatar_url

  if (profileQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-gray-500 text-sm animate-pulse">Loading profile…</div>
      </div>
    )
  }

  if (profileQuery.isError || !profile) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-red-400 text-sm">Failed to load profile.</div>
      </div>
    )
  }

  const memberSince = new Date(profile.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* User header */}
      <div className="flex items-center gap-5">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={profile.display_name}
            className="w-20 h-20 rounded-full object-cover ring-2 ring-gray-800"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-gray-800 flex items-center justify-center text-3xl font-bold text-gray-500">
            {profile.display_name.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-white">{profile.display_name}</h1>
          <p className="text-sm text-gray-400">@{profile.username}</p>
          <p className="text-xs text-gray-600 mt-1">Member since {memberSince}</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-3 bg-gray-900 rounded-xl p-5 flex flex-col items-center border border-gray-800">
          <span className="text-xs font-semibold uppercase tracking-widest text-pink-400 mb-1">
            Nemesis Score
          </span>
          <span className="text-5xl font-black bg-gradient-to-r from-pink-500 to-red-500 bg-clip-text text-transparent leading-none">
            {profile.nemesis_score.toLocaleString()}
          </span>
        </div>

        <div className="bg-gray-900 rounded-xl p-4 flex flex-col items-center border border-gray-800">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-1">
            Wins
          </span>
          <span className="text-3xl font-bold text-green-400">{profile.total_wins}</span>
        </div>

        <div className="bg-gray-900 rounded-xl p-4 flex flex-col items-center border border-gray-800">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-1">
            Losses
          </span>
          <span className="text-3xl font-bold text-red-400">{profile.total_losses}</span>
        </div>

        <div className="bg-gray-900 rounded-xl p-4 flex flex-col items-center border border-gray-800">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-1">
            Rivalries
          </span>
          <span className="text-3xl font-bold text-white">{profile.rivalry_count}</span>
        </div>
      </div>

      {/* Rivalries list */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Rivalries</h2>

        {rivalriesQuery.isLoading ? (
          <div className="text-gray-500 text-sm animate-pulse py-4">Loading rivalries…</div>
        ) : rivalries.length === 0 ? (
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 text-center">
            <p className="text-gray-500 text-sm">No rivalries yet.</p>
            <p className="text-gray-600 text-xs mt-1">
              Create or join one from the dashboard to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rivalries.map((rivalry) => (
              <Link
                key={rivalry.id}
                to={`/rivalry/${rivalry.id}`}
                className="block bg-gray-900 rounded-xl border border-gray-800 hover:border-pink-500/40 transition p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white">{rivalry.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {rivalry.member_count} member{rivalry.member_count !== 1 ? 's' : ''}
                      {rivalry.active_competitions > 0 && (
                        <span className="ml-2 text-pink-400">
                          {rivalry.active_competitions} active
                        </span>
                      )}
                    </p>
                  </div>
                  {rivalry.leader && (
                    <div className="text-right">
                      <p className="text-xs text-gray-600">Leading</p>
                      <p className="text-sm font-semibold text-pink-400">{rivalry.leader}</p>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
