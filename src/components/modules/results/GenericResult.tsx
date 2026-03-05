import { motion } from 'framer-motion'
import type { ActionConfig, ActionResult } from '@/lib/types'

interface Props {
    config: ActionConfig
    result: ActionResult
    isHost: boolean
    onRevealUser?: (userId: string) => void
    revealedUsers?: string[]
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

export default function GenericResult({ config, result }: Props) {
    const { value } = result
    const icon = MODULE_ICONS[config.type] ?? '🎲'

    // Number
    if (config.type === 'number' && !config.perUser) {
        return (
            <div className="text-center space-y-2">
                <div className="text-6xl font-extrabold text-brand-500">{String(value)}</div>
                <p className="text-sm text-gray-500">
                    Between {config.min} and {config.max}
                </p>
            </div>
        )
    }

    // Wheel
    if (config.type === 'wheel') {
        return (
            <div className="text-center space-y-3">
                <motion.div
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 150, damping: 10 }}
                    className="text-6xl"
                >
                    {icon}
                </motion.div>
                <div className="text-4xl font-extrabold text-brand-500">{String(value)}</div>
            </div>
        )
    }

    // Date
    if (config.type === 'date-picker') {
        return (
            <div className="text-center space-y-2">
                <div className="text-5xl">📅</div>
                <div className="text-2xl font-bold text-brand-500">{String(value)}</div>
            </div>
        )
    }

    // Picker (array of strings)
    if (config.type === 'picker' && Array.isArray(value)) {
        return (
            <div className="space-y-2 text-center">
                <p className="text-sm text-gray-500">
                    {value.length} item{value.length !== 1 ? 's' : ''} picked
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                    {(value as string[]).map((v, i) => (
                        <motion.span
                            key={i}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: i * 0.08 }}
                            className="badge-green text-base px-4 py-1.5"
                        >
                            {v}
                        </motion.span>
                    ))}
                </div>
            </div>
        )
    }

    // List order
    if (config.type === 'list-order' && Array.isArray(value)) {
        return (
            <div className="space-y-2">
                <p className="text-sm font-medium text-gray-500 text-center">Shuffled order:</p>
                <ol className="space-y-1.5">
                    {(value as string[]).map((v, i) => (
                        <motion.li
                            key={i}
                            initial={{ opacity: 0, x: -16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="flex items-center gap-3 py-2 px-3 rounded-xl bg-gray-50 dark:bg-gray-800"
                        >
                            <span className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
                                {i + 1}
                            </span>
                            <span className="text-sm font-medium">{v}</span>
                        </motion.li>
                    ))}
                </ol>
            </div>
        )
    }

    // Team generator
    if (config.type === 'team-generator' && Array.isArray(value)) {
        const teams = value as string[][]
        return (
            <div className="grid sm:grid-cols-2 gap-3">
                {teams.map((team, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="card p-3 space-y-2"
                    >
                        <h4 className="font-semibold text-sm text-brand-500">Team {i + 1}</h4>
                        <ul className="space-y-1">
                            {team.map((name) => (
                                <li key={name} className="text-sm py-1 px-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                    {name}
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                ))}
            </div>
        )
    }

    // Card dealer
    if (config.type === 'card-dealer' && value && typeof value === 'object' && !Array.isArray(value)) {
        const hands = value as Record<string, string[]>
        return (
            <div className="space-y-3">
                {Object.entries(hands).map(([player, hand], i) => (
                    <motion.div
                        key={player}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="card p-3 space-y-1"
                    >
                        <h4 className="font-semibold text-sm">{player}</h4>
                        <div className="flex flex-wrap gap-1.5">
                            {hand.map((card) => (
                                <span
                                    key={card}
                                    className={`font-mono text-sm px-2 py-0.5 rounded-lg border font-medium ${
                                        card.includes('♥') || card.includes('♦')
                                            ? 'border-red-300 text-red-600 bg-red-50 dark:bg-red-950/30 dark:text-red-400'
                                            : 'border-gray-300 text-gray-700 bg-gray-50 dark:bg-gray-800 dark:text-gray-300'
                                    }`}
                                >
                                    {card}
                                </span>
                            ))}
                        </div>
                    </motion.div>
                ))}
            </div>
        )
    }

    // Fallback
    return (
        <div className="text-center">
            <pre className="proof-box text-sm">{JSON.stringify(value, null, 2)}</pre>
        </div>
    )
}
