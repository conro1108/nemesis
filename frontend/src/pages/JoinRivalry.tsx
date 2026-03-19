import { useApi } from '../lib/hooks'
import { useMutation } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function JoinRivalry() {
  const { rivalryId, inviteCode } = useParams<{ rivalryId: string; inviteCode: string }>()
  const navigate = useNavigate()
  const api = useApi()
  const [joined, setJoined] = useState(false)

  const joinMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/rivalries/${rivalryId}/join`, { invite_code: inviteCode }),
    onSuccess: () => {
      setJoined(true)
      setTimeout(() => navigate(`/rivalry/${rivalryId}`), 800)
    },
  })

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 max-w-md w-full text-center space-y-6 shadow-xl">
        {/* Icon / branding */}
        <div className="text-5xl select-none">⚔️</div>

        <div>
          <h1 className="text-2xl font-bold text-white">
            You've been invited to join a rivalry!
          </h1>
          <p className="text-gray-400 text-sm mt-2">
            Accept the challenge, track your wins, and claim victory.
          </p>
        </div>

        {joinMutation.isError && (
          <div className="bg-red-950/50 border border-red-700/50 rounded-lg px-4 py-3">
            <p className="text-red-400 text-sm font-medium">Failed to join rivalry.</p>
            <p className="text-red-500/80 text-xs mt-0.5">
              {(joinMutation.error as Error)?.message ?? 'Something went wrong. Try again.'}
            </p>
          </div>
        )}

        {joined ? (
          <div className="bg-green-950/50 border border-green-700/50 rounded-lg px-4 py-3">
            <p className="text-green-400 text-sm font-semibold">Rivalry joined! Redirecting…</p>
          </div>
        ) : (
          <button
            onClick={() => joinMutation.mutate()}
            disabled={joinMutation.isPending}
            className="w-full py-4 rounded-xl text-lg font-bold text-white bg-gradient-to-r from-pink-600 to-red-600 hover:from-pink-500 hover:to-red-500 active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-pink-900/30"
          >
            {joinMutation.isPending ? 'Joining…' : 'Join Rivalry'}
          </button>
        )}

        <p className="text-gray-600 text-xs">
          Invite code: <span className="font-mono text-gray-500">{inviteCode}</span>
        </p>
      </div>
    </div>
  )
}
