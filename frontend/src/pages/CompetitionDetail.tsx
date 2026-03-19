import { useApi } from '../lib/hooks'
import type { Competition, CheckIn } from '../lib/types'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'

function formatRelativeTime(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase()
}

const PODIUM_COLORS: Record<number, { bg: string; text: string; label: string; ring: string }> = {
  1: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: '👑', ring: 'ring-yellow-400/50' },
  2: { bg: 'bg-gray-400/20', text: 'text-gray-300', label: '#2', ring: 'ring-gray-400/40' },
  3: { bg: 'bg-orange-700/20', text: 'text-orange-400', label: '#3', ring: 'ring-orange-500/40' },
}

const AVATAR_COLORS = [
  'bg-pink-600',
  'bg-violet-600',
  'bg-blue-600',
  'bg-emerald-600',
  'bg-rose-600',
  'bg-amber-600',
  'bg-cyan-600',
  'bg-fuchsia-600',
]

function avatarColor(userId: string): string {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

export default function CompetitionDetail() {
  const { id } = useParams<{ id: string }>()
  const api = useApi()
  const queryClient = useQueryClient()

  const [value, setValue] = useState('')
  const [note, setNote] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    data: competition,
    isLoading: compLoading,
    error: compError,
  } = useQuery<Competition>({
    queryKey: ['competition', id],
    queryFn: () => api.get(`/api/competitions/${id}`),
    enabled: !!id,
  })

  const {
    data: checkIns,
    isLoading: checkInsLoading,
  } = useQuery<CheckIn[]>({
    queryKey: ['competition-checkins', id],
    queryFn: () => api.get(`/api/competitions/${id}/check-ins`),
    enabled: !!id,
  })

  const mutation = useMutation({
    mutationFn: (payload: { value: number; note?: string }) =>
      api.post(`/api/competitions/${id}/check-in`, payload),
    onSuccess: () => {
      setValue('')
      setNote('')
      setSubmitError(null)
      queryClient.invalidateQueries({ queryKey: ['competition', id] })
      queryClient.invalidateQueries({ queryKey: ['competition-checkins', id] })
    },
    onError: (err: Error) => {
      setSubmitError(err.message || 'Failed to submit. Please try again.')
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = parseFloat(value)
    if (isNaN(parsed)) {
      setSubmitError('Please enter a valid number.')
      return
    }
    setSubmitError(null)
    mutation.mutate({ value: parsed, note: note.trim() || undefined })
  }

  if (compLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading competition…</p>
        </div>
      </div>
    )
  }

  if (compError || !competition) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <p className="text-red-400 font-semibold text-lg mb-2">Competition not found</p>
          <p className="text-gray-500 text-sm">
            {compError instanceof Error ? compError.message : 'Something went wrong.'}
          </p>
        </div>
      </div>
    )
  }

  const standings = competition.standings ?? []
  const maxTotal = standings.length > 0 ? Math.max(...standings.map((s) => s.total), 1) : 1
  const sortedCheckIns = checkIns ? [...checkIns].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  ) : []

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Back link */}
      <Link
        to={`/rivalry/${competition.rivalry_id}`}
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-pink-400 transition-colors group"
      >
        <svg
          className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back to rivalry
      </Link>

      {/* Header */}
      <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-white truncate">{competition.name}</h1>
              <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-pink-500/15 text-pink-400 text-xs font-semibold border border-pink-500/30">
                {competition.unit}
              </span>
            </div>
            {competition.description && (
              <p className="text-gray-400 text-sm mt-1">{competition.description}</p>
            )}
          </div>
          {competition.ongoing && (
            <span className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-xs text-gray-500">
          <span>
            Started{' '}
            <span className="text-gray-300">{formatDate(competition.start_date)}</span>
          </span>
          {competition.end_date ? (
            <span>
              Ends{' '}
              <span className="text-gray-300">{formatDate(competition.end_date)}</span>
            </span>
          ) : (
            <span className="text-gray-300">Ongoing — no end date</span>
          )}
          <span>
            Created{' '}
            <span className="text-gray-300">{formatDate(competition.created_at)}</span>
          </span>
        </div>
      </div>

      {/* Leaderboard */}
      <section>
        <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M5 3h14l-1.5 9H6.5L5 3zM3 21v-2a2 2 0 012-2h14a2 2 0 012 2v2H3z" />
            <path d="M12 12v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Leaderboard
        </h2>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
          {standings.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-sm">
              No entries yet. Be the first to log a check-in!
            </div>
          ) : (
            <ul className="divide-y divide-gray-800">
              {standings.map((standing) => {
                const podium = PODIUM_COLORS[standing.rank]
                const pct = maxTotal > 0 ? (standing.total / maxTotal) * 100 : 0
                const color = avatarColor(standing.user_id)

                return (
                  <li
                    key={standing.user_id}
                    className={`px-5 py-4 flex items-center gap-4 ${podium ? podium.bg : ''}`}
                  >
                    {/* Rank */}
                    <div className="w-8 shrink-0 text-center">
                      {standing.rank === 1 ? (
                        <span className="text-xl" title="1st place">👑</span>
                      ) : (
                        <span className={`text-sm font-bold ${podium ? podium.text : 'text-gray-500'}`}>
                          #{standing.rank}
                        </span>
                      )}
                    </div>

                    {/* Avatar */}
                    <div
                      className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-white ${color} ${podium ? `ring-2 ${podium.ring}` : ''}`}
                    >
                      {getInitial(standing.display_name)}
                    </div>

                    {/* Name + progress */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-medium text-white truncate">
                          {standing.display_name}
                        </span>
                        <div className="shrink-0 text-right">
                          <span className={`text-sm font-bold ${podium ? podium.text : 'text-gray-200'}`}>
                            {standing.total.toLocaleString()}
                          </span>
                          <span className="text-xs text-gray-500 ml-1">{competition.unit}</span>
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-pink-500 to-red-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {standing.check_ins} check-in{standing.check_ins !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Check-in form */}
      <section>
        <h2 className="text-lg font-semibold text-white mb-3">Log a Check-in</h2>

        <form
          onSubmit={handleSubmit}
          className="bg-gray-900 rounded-2xl p-6 border border-gray-800 space-y-4"
        >
          <div>
            <label htmlFor="value" className="block text-sm font-medium text-gray-300 mb-1.5">
              Value <span className="text-gray-500 font-normal">({competition.unit})</span>
            </label>
            <input
              id="value"
              type="number"
              step="any"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={`e.g. 10`}
              required
              className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder-gray-500 text-lg font-semibold focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition"
            />
          </div>

          <div>
            <label htmlFor="note" className="block text-sm font-medium text-gray-300 mb-1.5">
              Note{' '}
              <span className="text-gray-500 font-normal">(optional — flex a little)</span>
            </label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Personal best! Let's gooo 🔥"
              rows={2}
              className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition resize-none"
            />
          </div>

          {submitError && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending || !value}
            className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-400 hover:to-red-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            {mutation.isPending ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Logging…
              </span>
            ) : (
              'Log Check-in'
            )}
          </button>

          {mutation.isSuccess && (
            <p className="text-emerald-400 text-sm text-center font-medium animate-pulse">
              Check-in logged! Keep it up.
            </p>
          )}
        </form>
      </section>

      {/* Recent Activity */}
      <section className="pb-8">
        <h2 className="text-lg font-semibold text-white mb-3">Recent Activity</h2>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
          {checkInsLoading ? (
            <div className="py-10 flex justify-center">
              <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sortedCheckIns.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-sm">
              No activity yet. Log a check-in to get things started!
            </div>
          ) : (
            <ul className="divide-y divide-gray-800">
              {sortedCheckIns.map((ci, idx) => {
                const color = avatarColor(ci.user_id)
                const isFirst = idx === 0
                return (
                  <li key={ci.id} className="px-5 py-4 flex items-start gap-4">
                    {/* Avatar */}
                    <div
                      className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white ${color} mt-0.5`}
                    >
                      {getInitial(ci.display_name)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{ci.display_name}</span>
                        <span className="text-xs text-gray-500 shrink-0">
                          {formatRelativeTime(ci.created_at)}
                        </span>
                      </div>

                      <p className="text-sm text-gray-300 mt-0.5">
                        Logged{' '}
                        <span
                          className={`font-bold ${isFirst ? 'bg-gradient-to-r from-pink-400 to-red-400 bg-clip-text text-transparent' : 'text-white'}`}
                        >
                          {ci.value.toLocaleString()} {competition.unit}
                        </span>
                      </p>

                      {ci.note && (
                        <p className="text-xs text-gray-400 mt-1 italic">"{ci.note}"</p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
