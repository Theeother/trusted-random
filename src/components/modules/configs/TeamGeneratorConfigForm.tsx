import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function TeamGeneratorConfigForm({ onLaunch }: Props) {
    const [rawNames, setRaw] = useState('Alice\nBob\nCharlie\nDiana\nEve\nFrank')
    const [teamCount, setTeamCount] = useState(2)

    const names = rawNames
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    const valid = names.length >= teamCount && teamCount >= 2

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">👥</span>
                <div>
                    <h3 className="font-semibold">Team Generator</h3>
                    <p className="text-sm text-gray-500">Split a list of names into balanced random teams.</p>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-1.5">
                    Names <span className="text-gray-400">(one per line, {names.length} total)</span>
                </label>
                <textarea
                    className="input min-h-[120px] resize-y font-mono text-sm"
                    value={rawNames}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="One name per line…"
                />
            </div>

            <div>
                <label className="block text-sm font-medium mb-2">
                    Number of Teams: <strong>{teamCount}</strong>
                </label>
                <input
                    type="range"
                    min={2}
                    max={Math.max(2, names.length)}
                    value={teamCount}
                    onChange={(e) => setTeamCount(+e.target.value)}
                    className="w-full accent-brand-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-0.5">
                    <span>2</span>
                    <span>{Math.max(2, names.length)}</span>
                </div>
            </div>

            {names.length >= teamCount && (
                <p className="text-xs text-gray-400">~{Math.ceil(names.length / teamCount)} people per team</p>
            )}

            {!valid && (
                <p className="text-sm text-red-500">
                    Need at least {teamCount} names for {teamCount} teams.
                </p>
            )}

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'team-generator', names, teamCount })}
            >
                🚀 Generate {teamCount} Teams from {names.length} Names
            </button>
        </div>
    )
}
