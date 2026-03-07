import { motion, AnimatePresence } from 'framer-motion'
import type { Participant } from '@/lib/types'

interface Props {
    participants: Record<string, Participant>
    myId: string
    commitments?: Record<string, unknown>
    reveals?: Record<string, unknown>
}

export default function ParticipantList({ participants, myId, commitments, reveals }: Props) {
    const list = Object.values(participants).sort((a, b) => a.joinedAt - b.joinedAt)
    const spectatorCount = list.filter((p) => p.role === 'spectator').length
    const participantCount = list.length - spectatorCount

    return (
        <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Participants ({participantCount}){spectatorCount > 0 && ` · ${spectatorCount} watching`}
            </h3>
            <AnimatePresence>
                {list.map((p) => {
                    const hasCommitted = commitments && p.id in commitments
                    const hasRevealed = reveals && p.id in reveals

                    return (
                        <motion.div
                            key={p.id}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 12 }}
                            className="flex items-center gap-3 py-2 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/60"
                        >
                            {/* Online dot */}
                            <span
                                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                    p.online !== false ? 'bg-brand-400' : 'bg-gray-400'
                                }`}
                            />

                            {/* Name */}
                            <span className="text-sm font-medium flex-1 truncate">
                                {p.name}
                                {p.id === myId && <span className="ml-1.5 text-xs text-brand-500">(you)</span>}
                            </span>

                            {/* Role */}
                            {p.isHost && <span className="badge-blue text-xs">Host</span>}
                            {p.role === 'spectator' && <span className="text-xs text-gray-400">👁</span>}

                            {/* Trust status badges */}
                            {hasRevealed && <span className="badge-green">✓ Revealed</span>}
                            {!hasRevealed && hasCommitted && <span className="badge-yellow">🔒 Committed</span>}
                        </motion.div>
                    )
                })}
            </AnimatePresence>
        </div>
    )
}
