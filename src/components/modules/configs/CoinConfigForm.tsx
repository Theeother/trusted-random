import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function CoinConfigForm({ onLaunch }: Props) {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🎴</span>
                <div>
                    <h3 className="font-semibold">Coin Flip</h3>
                    <p className="text-sm text-gray-500">A fair, verifiable heads-or-tails flip.</p>
                </div>
            </div>
            <button className="btn-primary btn-lg w-full" onClick={() => onLaunch({ type: 'coin' })}>
                🚀 Start Coin Flip
            </button>
        </div>
    )
}
