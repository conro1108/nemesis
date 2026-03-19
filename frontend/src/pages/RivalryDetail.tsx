import { useState, useRef, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useApi } from '../lib/hooks'
import type { Rivalry, Competition, TrashTalkMessage } from '../lib/types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Avatar({
  url,
  name,
  size = 'sm',
}: {
  url: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const sizeClass = size === 'sm' ? 'w-7 h-7 text-xs' : size === 'md' ? 'w-9 h-9 text-sm' : 'w-11 h-11 text-base'
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${sizeClass} rounded-full object-cover ring-1 ring-gray-700 flex-shrink-0`}
      />
    )
  }
  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br from-pink-500 to-red-500 flex items-center justify-center font-semibold text-white flex-shrink-0`}
    >
      {initials}
    </div>
  )
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// ─── New Competition Modal ────────────────────────────────────────────────────

interface NewCompetitionModalProps {
  rivalryId: string
  onClose: () => void
  onCreated: () => void
}

function NewCompetitionModal({ rivalryId, onClose, onCreated }: NewCompetitionModalProps) {
  const api = useApi()
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('points')
  const [description, setDescription] = useState('')
  const [ongoing, setOngoing] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      api.post(`/api/rivalries/${rivalryId}/competitions`, {
        name: name.trim(),
        unit: unit.trim() || 'points',
        description: description.trim() || null,
        ongoing,
      }),
    onSuccess: () => {
      onCreated()
      onClose()
    },
    onError: (err: Error) => setError(err.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    mutation.mutate()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-5">New Competition</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Name *</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition"
              placeholder="e.g. Weekly Steps Challenge"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Unit</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition"
              placeholder="points"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Description (optional)</label>
            <textarea
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition resize-none"
              placeholder="What are you competing on?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 accent-pink-500"
              checked={ongoing}
              onChange={(e) => setOngoing(e.target.checked)}
            />
            <span className="text-sm text-gray-300">Ongoing (no end date)</span>
          </label>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !name.trim()}
              className="flex-1 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-red-500 text-white font-semibold text-sm hover:opacity-90 transition disabled:opacity-50"
            >
              {mutation.isPending ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Standings Bar ────────────────────────────────────────────────────────────

function StandingsBar({ standing, max }: { standing: { display_name: string; total: number; rank: number }; max: number }) {
  const pct = max > 0 ? Math.max(4, (standing.total / max) * 100) : 4
  const rankColors = ['text-yellow-400', 'text-gray-300', 'text-orange-400']
  const rankColor = rankColors[standing.rank - 1] ?? 'text-gray-500'

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`w-5 font-bold shrink-0 ${rankColor}`}>{standing.rank}</span>
      <span className="w-24 truncate text-gray-300 shrink-0">{standing.display_name}</span>
      <div className="flex-1 bg-gray-800 rounded-full h-2 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-pink-500 to-red-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-gray-400 shrink-0 w-10 text-right">{standing.total}</span>
    </div>
  )
}

// ─── Competition Card ─────────────────────────────────────────────────────────

function CompetitionCard({ comp, rivalryId }: { comp: Competition; rivalryId: string }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [checkInValue, setCheckInValue] = useState('')
  const [checkInFeedback, setCheckInFeedback] = useState<'success' | 'error' | null>(null)

  const checkInMutation = useMutation({
    mutationFn: (value: number) =>
      api.post(`/api/competitions/${comp.id}/check-in`, { value }),
    onSuccess: () => {
      setCheckInValue('')
      setCheckInFeedback('success')
      queryClient.invalidateQueries({ queryKey: ['competitions', rivalryId] })
      setTimeout(() => setCheckInFeedback(null), 2000)
    },
    onError: () => {
      setCheckInFeedback('error')
      setTimeout(() => setCheckInFeedback(null), 2000)
    },
  })

  const topStandings = (comp.standings ?? []).slice(0, 3)
  const maxTotal = topStandings[0]?.total ?? 0

  const handleCheckIn = (e: React.FormEvent) => {
    e.preventDefault()
    const val = parseFloat(checkInValue)
    if (!isNaN(val)) checkInMutation.mutate(val)
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col gap-4 hover:border-gray-700 transition">
      {/* Card Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            to={`/rivalry/${rivalryId}/competition/${comp.id}`}
            className="text-white font-semibold text-base hover:text-pink-400 transition"
          >
            {comp.name}
          </Link>
          {comp.description && (
            <p className="text-gray-500 text-sm mt-0.5 line-clamp-2">{comp.description}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 border border-gray-700">
            {comp.unit}
          </span>
          {comp.ongoing && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
              Ongoing
            </span>
          )}
        </div>
      </div>

      {/* Standings Preview */}
      {topStandings.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Standings</p>
          {topStandings.map((s) => (
            <StandingsBar key={s.user_id} standing={s} max={maxTotal} />
          ))}
        </div>
      ) : (
        <p className="text-gray-600 text-sm italic">No check-ins yet — be first!</p>
      )}

      {/* Quick Check-in */}
      <form onSubmit={handleCheckIn} className="flex items-center gap-2 pt-1 border-t border-gray-800">
        <input
          type="number"
          step="any"
          placeholder={`Log ${comp.unit}…`}
          value={checkInValue}
          onChange={(e) => setCheckInValue(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition"
        />
        <button
          type="submit"
          disabled={checkInMutation.isPending || !checkInValue}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-red-500 text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50 shrink-0"
        >
          {checkInMutation.isPending
            ? '…'
            : checkInFeedback === 'success'
            ? '✓'
            : checkInFeedback === 'error'
            ? '!'
            : 'Log'}
        </button>
        {checkInFeedback === 'success' && (
          <span className="text-green-400 text-xs">Logged!</span>
        )}
        {checkInFeedback === 'error' && (
          <span className="text-red-400 text-xs">Failed</span>
        )}
      </form>

      {/* View Full Detail Link */}
      <Link
        to={`/rivalry/${rivalryId}/competition/${comp.id}`}
        className="text-xs text-pink-400 hover:text-pink-300 transition text-right -mt-2"
      >
        View full detail →
      </Link>
    </div>
  )
}

// ─── Competitions Tab ─────────────────────────────────────────────────────────

function CompetitionsTab({ rivalryId }: { rivalryId: string }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)

  const { data: competitions, isLoading, isError } = useQuery<Competition[]>({
    queryKey: ['competitions', rivalryId],
    queryFn: () => api.get(`/api/rivalries/${rivalryId}/competitions`),
  })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Competitions</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-red-500 text-white text-sm font-semibold hover:opacity-90 transition"
        >
          <span className="text-base leading-none">+</span> New Competition
        </button>
      </div>

      {isLoading && (
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-2xl h-44 animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="bg-gray-900 border border-red-900/40 rounded-2xl p-6 text-red-400 text-sm">
          Failed to load competitions.
        </div>
      )}

      {!isLoading && !isError && competitions?.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 text-center">
          <p className="text-gray-400 text-lg mb-1">No competitions yet</p>
          <p className="text-gray-600 text-sm">Create one to start tracking your rivalry.</p>
        </div>
      )}

      {competitions && competitions.length > 0 && (
        <div className="flex flex-col gap-4">
          {competitions.map((comp) => (
            <CompetitionCard key={comp.id} comp={comp} rivalryId={rivalryId} />
          ))}
        </div>
      )}

      {showModal && (
        <NewCompetitionModal
          rivalryId={rivalryId}
          onClose={() => setShowModal(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ['competitions', rivalryId] })}
        />
      )}
    </div>
  )
}

// ─── Trash Talk Tab ───────────────────────────────────────────────────────────

function TrashTalkTab({ rivalryId }: { rivalryId: string }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [message, setMessage] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const feedEndRef = useRef<HTMLDivElement>(null)

  const { data: messages, isLoading, isError } = useQuery<TrashTalkMessage[]>({
    queryKey: ['trash-talk', rivalryId],
    queryFn: () => api.get(`/api/rivalries/${rivalryId}/trash-talk`),
    refetchInterval: 15_000,
  })

  // Scroll to bottom when messages arrive
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMutation = useMutation({
    mutationFn: (msg: string) =>
      api.post(`/api/rivalries/${rivalryId}/trash-talk`, { message: msg }),
    onSuccess: () => {
      setMessage('')
      setSendError(null)
      queryClient.invalidateQueries({ queryKey: ['trash-talk', rivalryId] })
    },
    onError: (err: Error) => setSendError(err.message),
  })

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) return
    sendMutation.mutate(trimmed)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(e as unknown as React.FormEvent)
    }
  }

  return (
    <div className="flex flex-col h-[60vh] min-h-[400px]">
      {/* Feed */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pb-4 pr-1 scrollbar-thin scrollbar-track-gray-900 scrollbar-thumb-gray-700">
        {isLoading && (
          <div className="flex flex-col gap-3 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="w-9 h-9 rounded-full bg-gray-800 animate-pulse shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-3 bg-gray-800 rounded w-28 animate-pulse" />
                  <div className="h-10 bg-gray-800 rounded-xl animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {isError && (
          <p className="text-red-400 text-sm pt-4">Failed to load messages.</p>
        )}

        {!isLoading && !isError && messages?.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center pt-10">
            <p className="text-gray-400 text-lg">No trash talk yet</p>
            <p className="text-gray-600 text-sm">Be the first to start something.</p>
          </div>
        )}

        {messages?.map((msg) => (
          <div key={msg.id} className="flex gap-3 items-start">
            <Avatar url={msg.avatar_url} name={msg.display_name} size="md" />
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-white">{msg.display_name}</span>
                <span className="text-xs text-gray-500">{formatTime(msg.created_at)}</span>
              </div>
              {msg.message && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl rounded-tl-sm px-4 py-2.5 text-sm text-gray-200 leading-relaxed break-words">
                  {msg.message}
                </div>
              )}
              {msg.giphy_url && (
                <img
                  src={msg.giphy_url}
                  alt="GIF"
                  className="rounded-xl max-w-xs max-h-48 object-cover mt-1 border border-gray-800"
                />
              )}
            </div>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

      {/* Compose */}
      <div className="border-t border-gray-800 pt-4 mt-auto">
        {sendError && (
          <p className="text-red-400 text-xs mb-2">{sendError}</p>
        )}
        <form onSubmit={handleSend} className="flex gap-2 items-end">
          <textarea
            rows={2}
            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition resize-none"
            placeholder="Say something… (Enter to send)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="submit"
            disabled={sendMutation.isPending || !message.trim()}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-red-500 text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50 self-end"
          >
            {sendMutation.isPending ? '…' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = 'competitions' | 'trash-talk'

export default function RivalryDetail() {
  const { id } = useParams<{ id: string }>()
  const api = useApi()
  const [activeTab, setActiveTab] = useState<Tab>('competitions')
  const [inviteToast, setInviteToast] = useState(false)

  const { data: rivalry, isLoading, isError } = useQuery<Rivalry>({
    queryKey: ['rivalry', id],
    queryFn: () => api.get(`/api/rivalries/${id}`),
    enabled: !!id,
  })

  const handleInvite = () => {
    if (!rivalry) return
    const url = `${window.location.origin}/join/${rivalry.id}/${rivalry.invite_code}`
    navigator.clipboard.writeText(url).then(() => {
      setInviteToast(true)
      setTimeout(() => setInviteToast(false), 2500)
    })
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-16 bg-gray-900 rounded-2xl animate-pulse" />
        <div className="h-10 bg-gray-900 rounded-xl animate-pulse w-64" />
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 bg-gray-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (isError || !rivalry) {
    return (
      <div className="bg-gray-900 border border-red-900/40 rounded-2xl p-8 text-center">
        <p className="text-red-400 font-semibold text-lg mb-1">Rivalry not found</p>
        <p className="text-gray-500 text-sm mb-4">It may have been deleted or you don't have access.</p>
        <Link to="/" className="text-pink-400 hover:text-pink-300 text-sm transition">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const members = rivalry.members ?? []

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Link to="/" className="text-gray-500 hover:text-gray-300 text-sm transition">
              Dashboard
            </Link>
            <span className="text-gray-700">/</span>
            <span className="text-gray-400 text-sm truncate">{rivalry.name}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
            {rivalry.name}
          </h1>
        </div>

        {/* Members + Invite */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Member avatar stack */}
          {members.length > 0 && (
            <div className="flex items-center">
              <div className="flex -space-x-2">
                {members.slice(0, 5).map((m) => (
                  <div key={m.id} title={m.display_name} className="ring-2 ring-gray-950 rounded-full">
                    <Avatar url={m.avatar_url} name={m.display_name} size="sm" />
                  </div>
                ))}
                {members.length > 5 && (
                  <div className="w-7 h-7 rounded-full bg-gray-800 ring-2 ring-gray-950 flex items-center justify-center text-xs text-gray-400 font-medium">
                    +{members.length - 5}
                  </div>
                )}
              </div>
              <span className="ml-2.5 text-sm text-gray-400">
                {members.length} {members.length === 1 ? 'member' : 'members'}
              </span>
            </div>
          )}

          {/* Invite button */}
          <div className="relative">
            <button
              onClick={handleInvite}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm font-medium"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
              Invite
            </button>
            {inviteToast && (
              <div className="absolute right-0 top-full mt-2 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-green-400 whitespace-nowrap shadow-lg z-10">
                Link copied!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-800 gap-1">
        {(['competitions', 'trash-talk'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-semibold capitalize transition border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-pink-500 text-pink-400'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab === 'competitions' ? 'Competitions' : 'Trash Talk'}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'competitions' && id && <CompetitionsTab rivalryId={id} />}
      {activeTab === 'trash-talk' && id && <TrashTalkTab rivalryId={id} />}
    </div>
  )
}
