import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function NumberConfigForm({ onLaunch }: Props) {
    const [min, setMin] = useState(1)
    const [max, setMax] = useState(100)
    const [perUser, setPerUser] = useState(false)

    const valid = min < max

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🔢</span>
                <div>
                    <h3 className="font-semibold">Random Number</h3>
                    <p className="text-sm text-gray-500">Pick a number in a given range.</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium mb-1.5">Minimum</label>
                    <input type="number" className="input" value={min} onChange={(e) => setMin(+e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1.5">Maximum</label>
                    <input type="number" className="input" value={max} onChange={(e) => setMax(+e.target.value)} />
                </div>
            </div>

            {!valid && <p className="text-sm text-red-500">Minimum must be less than maximum.</p>}

            <div className="flex items-center gap-3">
                <input
                    type="checkbox"
                    id="perUserNum"
                    checked={perUser}
                    onChange={(e) => setPerUser(e.target.checked)}
                    className="w-4 h-4 accent-brand-500"
                />
                <label htmlFor="perUserNum" className="text-sm font-medium cursor-pointer">
                    Each participant gets their own number
                </label>
            </div>

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'number', min, max, perUser })}
            >
                🚀 Start ({min} – {max}
                {perUser ? ', per player' : ''})
            </button>
        </div>
    )
}
