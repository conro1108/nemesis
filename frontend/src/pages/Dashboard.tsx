import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useApi } from '../lib/hooks'
import type { RivalrySummary } from '../lib/types'

const TAGLINES = [
  'Stay petty. Stay winning.',
  'Trash talk is a love language.',
  'Your nemesis is watching.',
  'Mediocrity is not an option.',
  'The scoreboard never lies.',
]

const tagline = TAGLINES[Math.floor(Math.random() * TAGLINES.length)]

export default function Dashboard() {
  const api = useApi()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [rivalryName, setRivalryName] = useState('')

  const { data: rivalries, isLoading, isError } = useQuery({
    queryKey: ['rivalries'],
    queryFn: () => api.get<RivalrySummary[]>('/api/rivalries'),
  })

  const createMutation = useMutation({
    mutationFn: (name: string) =>
      api.post<RivalrySummary>('/api/rivalries', { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rivalries'] })
      setShowModal(false)
      setRivalryName('')
    },
  })

  const handleCreate = () => {
    const trimmed = rivalryName.trim()
    if (!trimmed) return
    createMutation.mutate(trimmed)
  }

  const totalCompetitions = rivalries?.reduce(
    (sum, r) => sum + r.active_competitions,
    0,
  ) ?? 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Your Rivalries
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your ongoing vendettas and petty competitions.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm text-white bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-400 hover:to-red-400 transition-all duration-150 shadow-lg shadow-pink-900/30 active:scale-95"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Rivalry
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
          <p className="text-xs text-gray-500 uppercase tracking-widest font-medium">
            Total Rivalries
          </p>
          <p className="mt-1 text-3xl font-bold text-white">
            {isLoading ? '—' : (rivalries?.length ?? 0)}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
          <p className="text-xs text-gray-500 uppercase tracking-widest font-medium">
            Active Competitions
          </p>
          <p className="mt-1 text-3xl font-bold text-pink-400">
            {isLoading ? '—' : totalCompetitions}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex items-center">
          <p className="text-sm text-gray-400 italic leading-snug">
            "{tagline}"
          </p>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse h-36"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="text-center py-20">
          <p className="text-red-400 font-medium">
            Failed to load rivalries. Try refreshing.
          </p>
        </div>
      ) : rivalries && rivalries.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rivalries.map((rivalry) => (
            <Link
              key={rivalry.id}
              to={`/rivalry/${rivalry.id}`}
              className="group block bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 hover:bg-gray-900/70 transition-all duration-150 hover:scale-[1.02] hover:shadow-xl hover:shadow-black/30"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold text-white leading-tight group-hover:text-pink-300 transition-colors">
                  {rivalry.name}
                </h2>
                <svg
                  className="w-4 h-4 text-gray-600 group-hover:text-pink-500 transition-colors flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1.5">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  {rivalry.member_count} {rivalry.member_count === 1 ? 'member' : 'members'}
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      rivalry.active_competitions > 0 ? 'bg-green-500' : 'bg-gray-600'
                    }`}
                  />
                  {rivalry.active_competitions}{' '}
                  {rivalry.active_competitions === 1 ? 'competition' : 'competitions'}
                </span>
              </div>

              {rivalry.leader && (
                <div className="mt-3 pt-3 border-t border-gray-800">
                  <p className="text-xs text-gray-500">
                    Leading:{' '}
                    <span className="text-yellow-400 font-medium">
                      {rivalry.leader}
                    </span>
                  </p>
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center mb-5">
            <svg
              className="w-8 h-8 text-gray-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">
            No rivalries yet
          </h2>
          <p className="text-gray-500 max-w-sm mb-8 leading-relaxed">
            Every great nemesis story starts somewhere. Create your first
            rivalry, invite your friends, and let the pettiness begin.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="px-6 py-3 rounded-lg font-semibold text-white bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-400 hover:to-red-400 transition-all duration-150 shadow-lg shadow-pink-900/40 active:scale-95"
          >
            Create Your First Rivalry
          </button>
        </div>
      )}

      {/* Create Rivalry Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false)
              setRivalryName('')
              createMutation.reset()
            }
          }}
        >
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">New Rivalry</h2>
              <button
                onClick={() => {
                  setShowModal(false)
                  setRivalryName('')
                  createMutation.reset()
                }}
                className="text-gray-500 hover:text-gray-300 transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="rivalry-name"
                className="block text-sm font-medium text-gray-400"
              >
                Rivalry Name
              </label>
              <input
                id="rivalry-name"
                type="text"
                autoFocus
                placeholder="e.g. Office Nemeses, Sibling Warfare…"
                value={rivalryName}
                onChange={(e) => setRivalryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate()
                }}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-colors"
              />
            </div>

            {createMutation.isError && (
              <p className="text-sm text-red-400">
                {(createMutation.error as Error)?.message || 'Something went wrong.'}
              </p>
            )}

            <button
              onClick={handleCreate}
              disabled={!rivalryName.trim() || createMutation.isPending}
              className="w-full py-2.5 rounded-lg font-semibold text-sm text-white bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-400 hover:to-red-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 active:scale-95"
            >
              {createMutation.isPending ? 'Creating…' : 'Create Rivalry'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
