import { useState } from 'react'
import type { ActionConfig } from '@/lib/types'

interface Props {
    onLaunch: (c: ActionConfig) => void
}

export default function CardDealerConfigForm({ onLaunch }: Props) {
    const [decks, setDecks] = useState(1)
    const [cardsPerPlayer, setCpp] = useState(5)
    const [rawPlayers, setRaw] = useState('Alice\nBob\nCharlie')

    const players = rawPlayers
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    const totalCards = decks * 52
    const neededCards = players.length * cardsPerPlayer
    const valid = players.length >= 1 && cardsPerPlayer >= 1 && neededCards <= totalCards

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-4xl">🃏</span>
                <div>
                    <h3 className="font-semibold">Card Dealer</h3>
                    <p className="text-sm text-gray-500">Deal cards from a shuffled standard deck.</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium mb-1.5">Decks</label>
                    <input
                        type="number"
                        min={1}
                        max={6}
                        className="input"
                        value={decks}
                        onChange={(e) => setDecks(+e.target.value || 1)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1.5">Cards per Player</label>
                    <input
                        type="number"
                        min={1}
                        max={52}
                        className="input"
                        value={cardsPerPlayer}
                        onChange={(e) => setCpp(+e.target.value || 1)}
                    />
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-1.5">
                    Players <span className="text-gray-400">(one per line, {players.length} total)</span>
                </label>
                <textarea
                    className="input min-h-[100px] resize-y font-mono text-sm"
                    value={rawPlayers}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="One player per line…"
                />
            </div>

            <div className="text-xs text-gray-400 space-y-0.5">
                <p>
                    Cards available: {totalCards} | Cards needed: {neededCards}
                </p>
                {!valid && <p className="text-red-500">Not enough cards in the deck!</p>}
            </div>

            <button
                className="btn-primary btn-lg w-full"
                disabled={!valid}
                onClick={() => onLaunch({ type: 'card-dealer', decks, cardsPerPlayer, players })}
            >
                🚀 Deal {cardsPerPlayer} Cards to {players.length} Players
            </button>
        </div>
    )
}
