import { motion } from 'framer-motion'
import { update, ref } from 'firebase/database'
import { db } from '@/lib/firebase'
import type { Session, ActionResult } from '@/lib/types'
import CoinResult    from '@/components/modules/results/CoinResult'
import DiceResult    from '@/components/modules/results/DiceResult'
import GenericResult from '@/components/modules/results/GenericResult'
import ProofInspector from './ProofInspector'

interface Props {
  session: Session
  result: ActionResult
  isHost: boolean
  onReset: () => void
}

export default function ResultPanel({ session, result, isHost, onReset }: Props) {
  const config = session.currentAction!.config
  const revealedUsers = session.currentAction?.revealedUsers
    ? Object.keys(session.currentAction.revealedUsers)
    : []

  const handleRevealUser = async (userId: string) => {
    await update(ref(db, `sessions/${session.id}/currentAction/revealedUsers`), {
      [userId]: true,
    })
  }

  const renderResult = () => {
    if (config.type === 'coin') {
      return <CoinResult value={result.value as string} />
    }
    if (config.type === 'dice') {
      return (
        <DiceResult
          value={result.value as number[] | undefined}
          perUserResults={result.perUserResults}
          sides={(config as { sides: number }).sides}
          isHost={isHost}
          sessionId={session.id}
          onRevealUser={handleRevealUser}
          revealedUsers={revealedUsers}
          revealMode={(config as { revealMode?: 'simultaneous' | 'sequential' }).revealMode}
        />
      )
    }
    if (config.type === 'number' && config.perUser && result.perUserResults) {
      return (
        <div className="space-y-3">
          {result.perUserResults.map(r => (
            <div key={r.participantId} className="flex items-center justify-between card p-3">
              <span className="font-medium">{r.participantName}</span>
              <span className="text-3xl font-extrabold text-brand-500">{r.rolls[0]}</span>
            </div>
          ))}
        </div>
      )
    }
    return (
      <GenericResult
        config={config}
        result={result}
        isHost={isHost}
        onRevealUser={handleRevealUser}
        revealedUsers={revealedUsers}
      />
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-4"
    >
      <div className="card p-6 space-y-6">
        <div className="text-center">
          <motion.div
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="inline-block badge-green text-sm mb-3"
          >
            ✅ Result Computed
          </motion.div>
          <h2 className="text-xl font-bold capitalize">
            {config.type.replace('-', ' ')} Result
          </h2>
        </div>

        <div className="py-4">
          {renderResult()}
        </div>

        {isHost && (
          <button className="btn-secondary btn-lg w-full" onClick={onReset}>
            🔄 New Round
          </button>
        )}
        {!isHost && (
          <p className="text-center text-xs text-gray-400">Waiting for host to start next round…</p>
        )}
      </div>

      <ProofInspector result={result} participants={session.participants} />
    </motion.div>
  )
}

