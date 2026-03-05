import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

const PRESET_SIDES = [4, 6, 8, 10, 12, 20, 100]

export default function DiceConfigForm({ onLaunch }: Props) {
    const [sides, setSides] = useState(6)
    const [customSides, setCustomSides] = useState('')
    const [count, setCount] = useState(1)
    const [perUser, setPerUser] = useState(false)
    const [revealMode, setRevealMode] = useState<'simultaneous' | 'sequential'>('simultaneous')

    const effectiveSides = customSides ? parseInt(customSides) || sides : sides

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🎲</span>
                <div>
                    <h3 className="font-semibold">Dice Roll</h3>
                    <p className="text-sm text-gray-500">Custom dice with per-user roll support.</p>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-2">Die Type</label>
                <div className="flex flex-wrap gap-2">
                    {PRESET_SIDES.map((s) => (
                        <button
                            key={s}
                            onClick={() => {
                                setSides(s)
                                setCustomSides('')
                            }}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                                sides === s && !customSides
                                    ? 'bg-brand-500 text-white border-brand-500'
                                    : 'border-gray-300 dark:border-gray-600 hover:border-brand-400'
                            }`}
                        >
                            d{s}
                        </button>
                    ))}
                    <input
                        className="input w-20 text-sm py-1.5"
                        placeholder="Custom"
                        value={customSides}
                        onChange={(e) => setCustomSides(e.target.value.replace(/\D/g, ''))}
                        maxLength={4}
                    />
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-2">
                    Number of Dice per Roll: <strong>{count}</strong>
                </label>
                <input
                    type="range"
                    min={1}
                    max={10}
                    value={count}
                    onChange={(e) => setCount(+e.target.value)}
                    className="w-full accent-brand-500"
                />
            </div>

            <div className="flex items-center gap-3">
                <input
                    type="checkbox"
                    id="perUser"
                    checked={perUser}
                    onChange={(e) => setPerUser(e.target.checked)}
                    className="w-4 h-4 accent-brand-500"
                />
                <label htmlFor="perUser" className="text-sm font-medium cursor-pointer">
                    Each participant rolls their own dice
                </label>
            </div>

            {perUser && (
                <div>
                    <label className="block text-sm font-medium mb-2">Reveal Mode</label>
                    <div className="flex gap-2">
                        {(['simultaneous', 'sequential'] as const).map((m) => (
                            <button
                                key={m}
                                onClick={() => setRevealMode(m)}
                                className={`flex-1 py-2 rounded-lg text-sm border transition-all ${
                                    revealMode === m
                                        ? 'bg-brand-500 text-white border-brand-500'
                                        : 'border-gray-300 dark:border-gray-600 hover:border-brand-400'
                                }`}
                            >
                                {m === 'simultaneous' ? '⚡ Simultaneous' : '🎭 Sequential'}
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5">
                        {revealMode === 'simultaneous'
                            ? 'All results shown at once.'
                            : 'Host reveals results one by one — like a poker hand.'}
                    </p>
                </div>
            )}

            <button
                className="btn-primary btn-lg w-full"
                onClick={() =>
                    onLaunch({
                        type: 'dice',
                        sides: effectiveSides,
                        count,
                        perUser,
                        revealMode,
                    })
                }
            >
                🚀 Start Dice Roll (d{effectiveSides} × {count}
                {perUser ? ' per player' : ''})
            </button>
        </div>
    )
}
