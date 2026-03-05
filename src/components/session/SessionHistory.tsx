import { useState } from 'react'
import type { HistoryEntry } from '@/lib/types'

interface Props {
    history: HistoryEntry[]
    participants: Record<string, { name: string }>
}

const MODULE_ICONS: Record<string, string> = {
    coin: '🎴',
    dice: '🎲',
    number: '🔢',
    wheel: '🎡',
    picker: '🎯',
    'list-order': '📋',
    'card-dealer': '🃏',
    'team-generator': '👥',
    'date-picker': '📅',
}

function summarizeResult(entry: HistoryEntry): string {
    const { config, result } = entry
    const v = result.value
    switch (config.type) {
        case 'coin':
            return String(v)
        case 'dice':
            return Array.isArray(v) ? `[${(v as number[]).join(', ')}]` : 'Per-user rolls'
        case 'number':
            return result.perUserResults ? 'Per-user numbers' : String(v)
        case 'wheel':
            return String(v)
        case 'picker':
            return Array.isArray(v) ? (v as string[]).join(', ') : String(v)
        case 'list-order':
            return `${(v as string[]).length} items shuffled`
        case 'card-dealer':
            return 'Cards dealt'
        case 'team-generator':
            return `${(v as string[][]).length} teams formed`
        case 'date-picker':
            return String(v)
        default:
            return '—'
    }
}

export default function SessionHistory({ history, participants }: Props) {
    const [expanded, setExpanded] = useState<string | null>(null)

    if (history.length === 0) {
        return <div className="text-center py-8 text-sm text-gray-400">No actions yet. Start a round above!</div>
    }

    const sorted = [...history].sort((a, b) => b.completedAt - a.completedAt)

    return (
        <div className="space-y-2">
            {sorted.map((entry) => (
                <div key={entry.id} className="card overflow-hidden">
                    <button
                        className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                    >
                        <span className="text-2xl">{MODULE_ICONS[entry.config.type] ?? '🎲'}</span>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold capitalize">
                                {entry.config.type.replace('-', ' ')}
                            </div>
                            <div className="text-xs text-gray-500 truncate">{summarizeResult(entry)}</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                            <div className="text-xs text-gray-400">
                                {new Date(entry.completedAt).toLocaleTimeString()}
                            </div>
                            <span className="badge-green text-xs mt-0.5">✓ Verified</span>
                        </div>
                        <span className="text-gray-400 text-xs ml-1">{expanded === entry.id ? '▲' : '▼'}</span>
                    </button>

                    {expanded === entry.id && (
                        <div className="border-t border-gray-100 dark:border-gray-800 p-3 space-y-3 bg-gray-50/50 dark:bg-gray-900/50">
                            <div>
                                <p className="text-xs font-medium text-gray-400 mb-1">Combined Seed:</p>
                                <div className="proof-box">{entry.result.proof.combinedSeed}</div>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-gray-400">Participant Commitments:</p>
                                {Object.entries(entry.result.proof.commitments).map(([uid, hash]) => (
                                    <div key={uid} className="text-xs">
                                        <span className="font-medium text-gray-600 dark:text-gray-300">
                                            {participants[uid]?.name ?? uid.slice(0, 8)}:
                                        </span>{' '}
                                        <span className="proof-box inline">{hash.slice(0, 24)}…</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}
