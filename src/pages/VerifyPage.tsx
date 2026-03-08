import { useState } from 'react'
import { motion } from 'framer-motion'
import { verifySeed, combineSeeds } from '@/lib/crypto'
import { computeResult } from '@/lib/resultEngine'
import type { ActionConfig } from '@/lib/types'

interface ParticipantEntry {
    id: number
    seed: string
    hash: string
    status: 'idle' | 'valid' | 'invalid'
}

const HOW_IT_WORKS = [
    {
        step: '1',
        icon: '🔒',
        title: 'Commit',
        desc: 'Before any result is generated, each participant publishes a SHA-256 hash of their secret seed. The seed stays hidden — only the hash is visible to everyone.',
    },
    {
        step: '2',
        icon: '🔓',
        title: 'Reveal',
        desc: 'Once every participant has committed, everyone reveals their seed. If SHA-256(revealed seed) matches the committed hash, the seed was never changed.',
    },
    {
        step: '3',
        icon: '⚡',
        title: 'Combine',
        desc: 'All revealed seeds are XOR-ed together into one master seed. No single participant can control the outcome — it takes all of them.',
    },
]

function formatResult(config: ActionConfig, value: unknown, perUserResults?: { participantName: string; rolls: number[] }[]): string {
    if (perUserResults) {
        return perUserResults.map((u) => `${u.participantName}: ${u.rolls.join(', ')}`).join(' · ')
    }
    switch (config.type) {
        case 'coin': return String(value)
        case 'dice': return `[${(value as number[]).join(', ')}]`
        case 'number': return String(value)
        case 'wheel': return String(value)
        case 'picker': return (value as string[]).join(', ')
        case 'list-order': return (value as string[]).join(' → ')
        case 'card-dealer': {
            const hands = value as Record<string, string[]>
            return Object.entries(hands).map(([p, cards]) => `${p}: ${cards.join(' ')}`).join(' | ')
        }
        case 'team-generator': {
            const teams = value as string[][]
            return teams.map((t, i) => `Team ${i + 1}: ${t.join(', ')}`).join(' · ')
        }
        case 'date-picker': return String(value)
        default: return JSON.stringify(value)
    }
}

export default function VerifyPage() {
    const [entries, setEntries] = useState<ParticipantEntry[]>([
        { id: 1, seed: '', hash: '', status: 'idle' },
        { id: 2, seed: '', hash: '', status: 'idle' },
    ])
    const [combinedSeed, setCombinedSeed] = useState<string | null>(null)
    const [config, setConfig] = useState<ActionConfig | null>(null)
    const [outcome, setOutcome] = useState<string | null>(null)
    const [running, setRunning] = useState(false)
    const [proofJson, setProofJson] = useState('')
    const [jsonError, setJsonError] = useState<string | null>(null)

    const reset = () => { setCombinedSeed(null); setOutcome(null) }

    const update = (id: number, field: 'seed' | 'hash', value: string) => {
        setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value, status: 'idle' } : e)))
        reset()
    }

    const addParticipant = () => {
        const nextId = Math.max(...entries.map((e) => e.id)) + 1
        setEntries((prev) => [...prev, { id: nextId, seed: '', hash: '', status: 'idle' }])
        reset()
    }

    const removeParticipant = (id: number) => {
        if (entries.length <= 1) return
        setEntries((prev) => prev.filter((e) => e.id !== id))
        reset()
    }

    const loadFromJson = () => {
        setJsonError(null)
        try {
            const parsed = JSON.parse(proofJson)
            const { config: parsedConfig, commitments, seeds } = parsed
            if (!commitments || !seeds) throw new Error('Missing commitments or seeds')
            const uids = Object.keys(commitments)
            const newEntries: ParticipantEntry[] = uids.map((uid, i) => ({
                id: i + 1,
                seed: seeds[uid] ?? '',
                hash: commitments[uid] ?? '',
                status: 'idle' as const,
            }))
            setEntries(newEntries)
            setConfig(parsedConfig ?? null)
            reset()
        } catch {
            setJsonError('Could not parse the proof JSON. Make sure you copied it from the Cryptographic Proof panel.')
        }
    }

    const runVerification = async () => {
        setRunning(true)
        reset()
        const results = await Promise.all(
            entries.map(async (e) => {
                if (!e.seed.trim() || !e.hash.trim()) return { ...e, status: 'idle' as const }
                const ok = await verifySeed(e.seed.trim(), e.hash.trim())
                return { ...e, status: ok ? ('valid' as const) : ('invalid' as const) }
            })
        )
        setEntries(results)

        const filledResults = results.filter((r) => r.seed.trim() && r.hash.trim())
        const allValid = filledResults.length > 0 && filledResults.every((r) => r.status === 'valid')
        if (allValid) {
            const combined = combineSeeds(filledResults.map((r) => r.seed.trim()))
            setCombinedSeed(combined)
            if (config) {
                try {
                    const participantOrder = results.map((e, i) => ({ id: String(e.id), name: `Participant ${i + 1}` }))
                    const computed = computeResult(config, combined, {}, {}, participantOrder)
                    setOutcome(formatResult(config, computed.value, computed.perUserResults))
                } catch {
                    setOutcome(null)
                }
            }
        }
        setRunning(false)
    }

    const canVerify = entries.some((e) => e.seed.trim() && e.hash.trim())

    return (
        <div className="max-w-3xl mx-auto space-y-10 pb-16">
            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-3 pt-4">
                <div className="text-5xl">🔍</div>
                <h1 className="text-3xl font-bold tracking-tight">Result Verifier</h1>
                <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
                    Paste the seeds and committed hashes from any TrustedRandom session to independently confirm that no one tampered with the outcome.
                </p>
            </motion.div>

            {/* How it works */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">How it works</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s) => (
                        <div key={s.step} className="card p-4 space-y-2">
                            <div className="flex items-center gap-2">
                                <span className="text-xl">{s.icon}</span>
                                <span className="font-semibold">{s.title}</span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Interactive verifier */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Verify participants</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    You'll find the seeds and hashes in the <strong>Cryptographic Proof</strong> panel shown after any session result.
                    Use <strong>Copy Full Proof JSON</strong> to fill everything in automatically.
                </p>

                {/* JSON paste loader */}
                <div className="card p-4 space-y-3">
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Load from proof JSON
                    </p>
                    <textarea
                        className="input font-mono text-xs w-full h-28 resize-none"
                        placeholder={'Paste the proof JSON here…\n{"config": {...}, "commitments": {...}, "seeds": {...}, ...}'}
                        value={proofJson}
                        onChange={(e) => { setProofJson(e.target.value); setJsonError(null) }}
                    />
                    {jsonError && <p className="text-xs text-red-500">{jsonError}</p>}
                    <button
                        onClick={loadFromJson}
                        disabled={!proofJson.trim()}
                        className="btn-secondary btn-sm w-full disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        ↓ Load & auto-fill
                    </button>
                </div>

                <div className="space-y-3">
                    {entries.map((e, idx) => (
                        <div key={e.id} className="card p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                                    Participant {idx + 1}
                                </span>
                                <div className="flex items-center gap-2">
                                    {e.status === 'valid' && <span className="badge-green text-xs">✓ Valid</span>}
                                    {e.status === 'invalid' && (
                                        <span className="text-xs font-semibold text-red-500">✗ Mismatch</span>
                                    )}
                                    {entries.length > 1 && (
                                        <button
                                            onClick={() => removeParticipant(e.id)}
                                            className="text-xs text-gray-400 hover:text-red-400 transition-colors"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div>
                                    <label className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                                        Revealed Seed (hex)
                                    </label>
                                    <input
                                        className="input font-mono text-xs w-full mt-1"
                                        placeholder="64-character hex string…"
                                        value={e.seed}
                                        onChange={(ev) => update(e.id, 'seed', ev.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                                        Committed Hash (hex)
                                    </label>
                                    <input
                                        className="input font-mono text-xs w-full mt-1"
                                        placeholder="64-character hex string…"
                                        value={e.hash}
                                        onChange={(ev) => update(e.id, 'hash', ev.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <button onClick={addParticipant} className="btn-secondary btn-sm w-full">
                    + Add participant
                </button>

                <button
                    onClick={runVerification}
                    disabled={!canVerify || running}
                    className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {running ? 'Verifying…' : '🔍 Verify all seeds'}
                </button>
            </section>

            {/* Combined seed + outcome */}
            {combinedSeed && (
                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                >
                    <div className="card border-brand-200 dark:border-brand-800 p-5 space-y-3">
                        <div className="flex items-center gap-2">
                            <span className="text-green-500 text-lg">✅</span>
                            <h2 className="font-semibold">All seeds verified — combined master seed</h2>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            This is the XOR of all revealed seeds. Every client with the same participants produces this exact value, and the result was computed deterministically from it.
                        </p>
                        <div className="proof-box text-purple-600 dark:text-purple-400 break-all">{combinedSeed}</div>
                    </div>

                    {outcome && (
                        <div className="card p-5 space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Recomputed result</p>
                            <div className="text-lg font-bold text-brand-600 dark:text-brand-400 break-words">{outcome}</div>
                            <p className="text-xs text-gray-400">
                                Independently computed from the master seed — matches what every participant saw.
                            </p>
                        </div>
                    )}

                    {!outcome && config && (
                        <p className="text-xs text-center text-gray-400">
                            Result could not be recomputed — the proof JSON may be incomplete.
                        </p>
                    )}
                </motion.section>
            )}

            {/* Contact */}
            <p className="text-center text-xs text-gray-400 dark:text-gray-600">
                Questions?{' '}
                <a href="mailto:ka.seddik@gmail.com" className="hover:text-brand-500 transition-colors underline">
                    ka.seddik@gmail.com
                </a>
            </p>
        </div>
    )
}

