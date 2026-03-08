import { motion } from 'framer-motion'
import type { Session } from '@/lib/types'

interface Props {
    session: Session
    myId: string
    mySeed: string | null
    onReveal: () => void
}

export default function RevealPhase({ session, myId, mySeed, onReveal }: Props) {
    const { currentAction, participants } = session
    const reveals = currentAction?.reveals ?? {}
    const commitments = currentAction?.commitments ?? {}
    const total = Object.values(participants).filter((p) => p.online !== false && p.role !== 'spectator').length
    const revealed = Object.keys(reveals).length
    const iHaveRevealed = myId in reveals

    return (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6 space-y-5">
            <div className="text-center space-y-2">
                <div className="text-5xl">🔓</div>
                <h2 className="text-xl font-bold">Reveal Phase</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                    All commitments are in! Now everyone reveals their secret seed. The result will be computed from all
                    seeds combined.
                </p>
            </div>

            {/* Progress */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="font-medium">Seeds revealed</span>
                    <span className="text-brand-500 font-bold">
                        {revealed} / {total}
                    </span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-brand-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${total > 0 ? (revealed / total) * 100 : 0}%` }}
                        transition={{ duration: 0.4 }}
                    />
                </div>
            </div>

            {/* Per-participant status */}
            <div className="space-y-2">
                {Object.values(participants)
                    .filter((p) => p.online !== false && p.role !== 'spectator')
                    .map((p) => (
                        <div key={p.id} className="space-y-1">
                            <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                                <span className="text-sm font-medium">
                                    {p.name}
                                    {p.id === myId && ' (you)'}
                                </span>
                                {p.id in reveals ? (
                                    <span className="badge-green">✓ Revealed</span>
                                ) : (
                                    <span className="badge-yellow">🔒 Committed</span>
                                )}
                            </div>
                            {/* Show hash for committed, seed for revealed */}
                            {p.id in reveals ? (
                                <div className="proof-box text-xs mx-3 text-brand-600 dark:text-brand-400">
                                    seed: {reveals[p.id].seed.slice(0, 32)}…
                                </div>
                            ) : p.id in commitments ? (
                                <div className="proof-box text-xs mx-3 text-gray-400">
                                    hash: {commitments[p.id].hash.slice(0, 32)}…
                                </div>
                            ) : null}
                        </div>
                    ))}
            </div>

            {/* CTA */}
            {!iHaveRevealed && mySeed && (
                <button className="btn-primary btn-lg w-full" onClick={onReveal}>
                    🔓 Reveal My Seed
                </button>
            )}
            {iHaveRevealed && (
                <p className="text-center text-sm text-gray-500">✅ Your seed is revealed. Waiting for others…</p>
            )}
            {!mySeed && !iHaveRevealed && (
                <p className="text-center text-sm text-red-500">
                    ⚠️ Your seed was lost (page reload?). You cannot reveal this round.
                </p>
            )}
        </motion.div>
    )
}
