import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

function today(): string {
    return new Date().toISOString().split('T')[0]
}

function inDays(n: number): string {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return d.toISOString().split('T')[0]
}

export default function DatePickerConfigForm({ onLaunch }: Props) {
    const [startDate, setStart] = useState(today())
    const [endDate, setEnd] = useState(inDays(30))

    const valid = startDate && endDate && startDate < endDate

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">📅</span>
                <div>
                    <h3 className="font-semibold">Date Picker</h3>
                    <p className="text-sm text-gray-500">Pick a random date within a range.</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium mb-1.5">Start Date</label>
                    <input type="date" className="input" value={startDate} onChange={(e) => setStart(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1.5">End Date</label>
                    <input type="date" className="input" value={endDate} onChange={(e) => setEnd(e.target.value)} />
                </div>
            </div>

            {!valid && <p className="text-sm text-red-500">Start date must be before end date.</p>}

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'date-picker', startDate, endDate })}
            >
                🚀 Pick Random Date
            </button>
        </div>
    )
}
