import { useState } from 'react'
import { motion } from 'framer-motion'
import { verifySeed, combineSeeds } from '@/lib/crypto'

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

export default function VerifyPage() {
    const [entries, setEntries] = useState<ParticipantEntry[]>([
        { id: 1, seed: '', hash: '', status: 'idle' },
        { id: 2, seed: '', hash: '', status: 'idle' },
    ])
    const [combinedSeed, setCombinedSeed] = useState<string | null>(null)
    const [running, setRunning] = useState(false)

    const update = (id: number, field: 'seed' | 'hash', value: string) => {
        setEntries((prev) =>
            prev.map((e) => (e.id === id ? { ...e, [field]: value, status: 'idle' } : e))
        )
        setCombinedSeed(null)
    }

    const addParticipant = () => {
        const nextId = Math.max(...entries.map((e) => e.id)) + 1
        setEntries((prev) => [...prev, { id: nextId, seed: '', hash: '', status: 'idle' }])
        setCombinedSeed(null)
    }

    const removeParticipant = (id: number) => {
        if (entries.length <= 2) return
        setEntries((prev) => prev.filter((e) => e.id !== id))
        setCombinedSeed(null)
    }

    const runVerification = async () => {
        setRunning(true)
        setCombinedSeed(null)
        const results = await Promise.all(
            entries.map(async (e) => {
                if (!e.seed.trim() || !e.hash.trim()) return { ...e, status: 'idle' as const }
                const ok = await verifySeed(e.seed.trim(), e.hash.trim())
                return { ...e, status: ok ? ('valid' as const) : ('invalid' as const) }
            })
        )
        setEntries(results)

        const allValid = results.every((r) => r.status === 'valid')
        if (allValid) {
            const combined = combineSeeds(results.map((r) => r.seed.trim()))
            setCombinedSeed(combined)
        }
        setRunning(false)
    }

    const canVerify = entries.every((e) => e.seed.trim() && e.hash.trim())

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
                </p>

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
                                    {entries.length > 2 && (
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

            {/* Combined seed result */}
            {combinedSeed && (
                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card border-brand-200 dark:border-brand-800 p-5 space-y-3"
                >
                    <div className="flex items-center gap-2">
                        <span className="text-green-500 text-lg">✅</span>
                        <h2 className="font-semibold">All seeds verified — combined master seed</h2>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        This is the XOR of all revealed seeds. Every client with the same participants produces this exact value, and the result was computed deterministically from it.
                    </p>
                    <div className="proof-box text-purple-600 dark:text-purple-400 break-all">{combinedSeed}</div>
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

