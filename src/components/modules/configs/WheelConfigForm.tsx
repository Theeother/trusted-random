import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

interface Option {
    label: string
    weight: number
}

export default function WheelConfigForm({ onLaunch }: Props) {
    const [options, setOptions] = useState<Option[]>([
        { label: 'Option A', weight: 1 },
        { label: 'Option B', weight: 1 },
        { label: 'Option C', weight: 1 },
    ])
    const [newLabel, setNewLabel] = useState('')

    const update = (i: number, field: keyof Option, val: string | number) =>
        setOptions((opts) => opts.map((o, idx) => (idx === i ? { ...o, [field]: val } : o)))

    const add = () => {
        if (!newLabel.trim()) return
        setOptions((o) => [...o, { label: newLabel.trim(), weight: 1 }])
        setNewLabel('')
    }

    const remove = (i: number) => setOptions((o) => o.filter((_, idx) => idx !== i))

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🎡</span>
                <div>
                    <h3 className="font-semibold">Spin Wheel</h3>
                    <p className="text-sm text-gray-500">Weighted custom options on a virtual wheel.</p>
                </div>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {options.map((o, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <input
                            className="input flex-1 text-sm py-1.5"
                            value={o.label}
                            onChange={(e) => update(i, 'label', e.target.value)}
                            placeholder="Label"
                        />
                        <input
                            type="number"
                            min={1}
                            className="input w-16 text-sm py-1.5 text-center"
                            value={o.weight}
                            onChange={(e) => update(i, 'weight', +e.target.value || 1)}
                            title="Weight"
                        />
                        <button onClick={() => remove(i)} className="btn-ghost p-1 text-red-500">
                            ✕
                        </button>
                    </div>
                ))}
            </div>

            <div className="flex gap-2">
                <input
                    className="input flex-1 text-sm"
                    placeholder="New option label…"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && add()}
                />
                <button className="btn-secondary btn-sm" onClick={add}>
                    Add
                </button>
            </div>

            <p className="text-xs text-gray-400">
                Weight = relative probability. Weight 2 is twice as likely as weight 1.
            </p>

            <button
                className="btn-primary btn-lg w-full"
                disabled={options.length < 2}
                onClick={() => onLaunch({ type: 'wheel', options })}
            >
                🚀 Spin the Wheel ({options.length} options)
            </button>
        </div>
    )
}
