import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function PickerConfigForm({ onLaunch }: Props) {
    const [raw, setRaw] = useState('Alice\nBob\nCharlie\nDiana')
    const [count, setCount] = useState(1)
    const [withReplacement, setWithReplacement] = useState(false)

    const items = raw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    const valid = items.length >= 1 && count >= 1 && (withReplacement || count <= items.length)

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🎯</span>
                <div>
                    <h3 className="font-semibold">Random Picker</h3>
                    <p className="text-sm text-gray-500">Pick N items from a list.</p>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-1.5">
                    Items <span className="text-gray-400">(one per line, {items.length} total)</span>
                </label>
                <textarea
                    className="input min-h-[120px] resize-y font-mono text-sm"
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="One item per line…"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium mb-1.5">Pick count</label>
                    <input
                        type="number"
                        min={1}
                        max={withReplacement ? 999 : items.length}
                        className="input"
                        value={count}
                        onChange={(e) => setCount(+e.target.value)}
                    />
                </div>
                <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={withReplacement}
                            onChange={(e) => setWithReplacement(e.target.checked)}
                            className="w-4 h-4 accent-brand-500"
                        />
                        Allow repeats
                    </label>
                </div>
            </div>

            {!valid && (
                <p className="text-sm text-red-500">
                    Can't pick {count} unique items from {items.length}. Enable repeats or reduce count.
                </p>
            )}

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'picker', items, count, withReplacement })}
            >
                🚀 Pick {count} from {items.length}
            </button>
        </div>
    )
}
