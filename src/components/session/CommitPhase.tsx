import { motion } from 'framer-motion'
import type { Session } from '@/lib/types'

interface Props {
    session: Session
    myId: string
    myHash: string | null
    onCommit: () => void
}

export default function CommitPhase({ session, myId, myHash, onCommit }: Props) {
    const { currentAction, participants } = session
    const commitments = currentAction?.commitments ?? {}
    const total = Object.values(participants).filter((p) => p.online !== false && p.role !== 'spectator').length
    const committed = Object.keys(commitments).length
    const iHaveCommitted = myId in commitments

    return (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6 space-y-5">
            <div className="text-center space-y-2">
                <div className="text-5xl">🔒</div>
                <h2 className="text-xl font-bold">Commitment Phase</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                    Everyone generates a secret random seed and publishes its cryptographic hash. Nobody can see the
                    seed — only the hash.
                </p>
            </div>

            {/* Progress */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="font-medium">Commits received</span>
                    <span className="text-brand-500 font-bold">
                        {committed} / {total}
                    </span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-brand-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${total > 0 ? (committed / total) * 100 : 0}%` }}
                        transition={{ duration: 0.4 }}
                    />
                </div>
            </div>

            {/* Per-participant status */}
            <div className="space-y-2">
                {Object.values(participants)
                    .filter((p) => p.online !== false && p.role !== 'spectator')
                    .map((p) => (
                        <div
                            key={p.id}
                            className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 dark:bg-gray-800"
                        >
                            <span className="text-sm font-medium">
                                {p.name}
                                {p.id === myId && ' (you)'}
                            </span>
                            {p.id in commitments ? (
                                <span className="badge-green">🔒 Committed</span>
                            ) : (
                                <span className="badge-gray">⏳ Waiting…</span>
                            )}
                        </div>
                    ))}
            </div>

            {/* My commitment display */}
            {iHaveCommitted && myHash && (
                <div className="space-y-1">
                    <p className="text-xs font-medium text-gray-500">Your committed hash:</p>
                    <div className="proof-box text-brand-600 dark:text-brand-400">{myHash}</div>
                </div>
            )}

            {/* CTA */}
            {!iHaveCommitted && (
                <button className="btn-primary btn-lg w-full" onClick={onCommit}>
                    🔒 Generate & Commit My Seed
                </button>
            )}
            {iHaveCommitted && (
                <p className="text-center text-sm text-gray-500">
                    ✅ Your commitment is on record. Waiting for others…
                </p>
            )}
        </motion.div>
    )
}
