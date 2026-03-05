import { motion } from 'framer-motion'
import type { UserDiceResult } from '@/lib/types'

const DICE_FACES: Record<number, string> = {
    1: '⚀',
    2: '⚁',
    3: '⚂',
    4: '⚃',
    5: '⚄',
    6: '⚅',
}

function DieFace({ value, sides }: { value: number; sides: number }) {
    const face = sides === 6 ? (DICE_FACES[value] ?? '🎲') : '🎲'
    return (
        <motion.div
            initial={{ rotate: -180, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12 }}
            className="inline-flex flex-col items-center gap-1"
        >
            <span className="text-5xl">{face}</span>
            {sides !== 6 && <span className="text-3xl font-extrabold text-brand-500">{value}</span>}
        </motion.div>
    )
}

interface Props {
    value?: number[]
    perUserResults?: UserDiceResult[]
    sides: number
    isHost: boolean
    sessionId: string
    onRevealUser?: (userId: string) => void
    revealedUsers?: string[]
    revealMode?: 'simultaneous' | 'sequential'
}

export default function DiceResult({
    value,
    perUserResults,
    sides,
    isHost,
    onRevealUser,
    revealedUsers = [],
    revealMode = 'simultaneous',
}: Props) {
    // Shared roll
    if (value) {
        return (
            <div className="text-center space-y-3">
                <div className="flex flex-wrap justify-center gap-4">
                    {value.map((v, i) => (
                        <DieFace key={i} value={v} sides={sides} />
                    ))}
                </div>
                {value.length > 1 && (
                    <p className="text-sm text-gray-500">
                        Total: <strong className="text-brand-500">{value.reduce((a, b) => a + b, 0)}</strong>
                    </p>
                )}
            </div>
        )
    }

    // Per-user rolls
    if (perUserResults) {
        return (
            <div className="space-y-4">
                {perUserResults.map((r) => {
                    const isRevealed = revealMode === 'simultaneous' || revealedUsers.includes(r.participantId)
                    return (
                        <div key={r.participantId} className="card p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold">{r.participantName}</span>
                                {!isRevealed && isHost && revealMode === 'sequential' && (
                                    <button
                                        className="btn-primary btn-sm"
                                        onClick={() => onRevealUser?.(r.participantId)}
                                    >
                                        Reveal
                                    </button>
                                )}
                            </div>
                            {isRevealed ? (
                                <div className="flex flex-wrap gap-3 items-center">
                                    {r.rolls.map((v, i) => (
                                        <DieFace key={i} value={v} sides={sides} />
                                    ))}
                                    {r.rolls.length > 1 && (
                                        <span className="text-sm text-gray-500 ml-2">
                                            Total: <strong>{r.rolls.reduce((a, b) => a + b, 0)}</strong>
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <div className="text-4xl text-center">🔒</div>
                            )}
                        </div>
                    )
                })}
            </div>
        )
    }

    return null
}
