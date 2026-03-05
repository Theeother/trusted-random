import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function ListOrderConfigForm({ onLaunch }: Props) {
    const [raw, setRaw] = useState('Alice\nBob\nCharlie\nDiana\nEve')

    const items = raw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    const valid = items.length >= 2

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">📋</span>
                <div>
                    <h3 className="font-semibold">List Order</h3>
                    <p className="text-sm text-gray-500">
                        Randomly shuffle the order of items (e.g. draft order, turn order).
                    </p>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-1.5">
                    Items <span className="text-gray-400">(one per line, {items.length} total)</span>
                </label>
                <textarea
                    className="input min-h-[140px] resize-y font-mono text-sm"
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="One item per line…"
                />
            </div>

            {!valid && <p className="text-sm text-red-500">Need at least 2 items to shuffle.</p>}

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'list-order', items })}
            >
                🚀 Shuffle {items.length} Items
            </button>
        </div>
    )
}
