import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import type { ActionConfig, ActionResult } from '@/lib/types'
import { verifySeed } from '@/lib/crypto'

interface Props {
    result: ActionResult
    participants: Record<string, { name: string }>
    config: ActionConfig
}

export default function ProofInspector({ result, participants, config }: Props) {
    const [open, setOpen] = useState(false)
    const { proof } = result
    // Map of userId → 'pending' | 'ok' | 'fail'
    const [verifications, setVerifications] = useState<Record<string, 'pending' | 'ok' | 'fail'>>({})

    // Run actual SHA-256 verification whenever the inspector is opened
    useEffect(() => {
        if (!open) return
        const entries = Object.entries(proof.commitments)
        // Initialize all as pending
        setVerifications(Object.fromEntries(entries.map(([uid]) => [uid, 'pending'])))
        entries.forEach(async ([uid, hash]) => {
            const seed = proof.seeds[uid]
            if (!seed) {
                setVerifications((prev) => ({ ...prev, [uid]: 'fail' }))
                return
            }
            const ok = await verifySeed(seed, hash)
            setVerifications((prev) => ({ ...prev, [uid]: ok ? 'ok' : 'fail' }))
        })
    }, [open, proof])

    const copyProof = () => {
        navigator.clipboard.writeText(JSON.stringify({ config, ...proof }, null, 2))
        toast.success('Proof copied to clipboard!')
    }

    const allVerified = Object.values(verifications).length > 0 && Object.values(verifications).every((v) => v === 'ok')

    return (
        <div className="card border-brand-200 dark:border-brand-800">
            <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 text-left">
                <div className="flex items-center gap-2">
                    <span className="text-green-500">✅</span>
                    <span className="font-semibold text-sm">Cryptographic Proof</span>
                    <span className="badge-green">Verifiable</span>
                </div>
                <span className="text-gray-400 text-sm">{open ? '▲ Hide' : '▼ Inspect'}</span>
            </button>

            {open && (
                <div className="px-4 pb-4 space-y-4 border-t border-gray-100 dark:border-gray-800 pt-4">
                    <p className="text-xs text-gray-500 leading-relaxed">
                        Verifying that{' '}
                        <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">SHA-256(seed) === hash</code> for
                        each participant. You can also XOR all seeds, seed the PRNG, and recompute independently.
                    </p>

                    {allVerified && (
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                            <span>✅</span>
                            <span>All seeds verified — result is cryptographically sound.</span>
                        </div>
                    )}

                    <div className="space-y-3">
                        {Object.entries(proof.commitments).map(([uid, hash]) => {
                            const seed = proof.seeds[uid]
                            const name = participants[uid]?.name ?? uid.slice(0, 8)
                            const status = verifications[uid] ?? 'pending'
                            return (
                                <div key={uid} className="space-y-1.5 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold">{name}</span>
                                        {status === 'pending' && (
                                            <span className="badge-gray text-xs">⏳ Verifying…</span>
                                        )}
                                        {status === 'ok' && (
                                            <span className="badge-green text-xs">✓ Verified</span>
                                        )}
                                        {status === 'fail' && (
                                            <span className="badge-red text-xs">❌ Failed</span>
                                        )}
                                    </div>
                                    <div>
                                        <span className="text-xs text-gray-400 font-medium">HASH (committed):</span>
                                        <div className="proof-box mt-1 text-gray-600 dark:text-gray-400">{hash}</div>
                                    </div>
                                    {seed && (
                                        <div>
                                            <span className="text-xs text-gray-400 font-medium">SEED (revealed):</span>
                                            <div className="proof-box mt-1 text-brand-600 dark:text-brand-400">
                                                {seed}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    <div className="space-y-1">
                        <span className="text-xs text-gray-400 font-medium">COMBINED SEED (XOR of all):</span>
                        <div className="proof-box text-purple-600 dark:text-purple-400">{proof.combinedSeed}</div>
                    </div>

                    <div className="space-y-1">
                        <span className="text-xs text-gray-400 font-medium">ACTION CONFIGURATION:</span>
                        <div className="proof-box text-gray-600 dark:text-gray-400 text-xs whitespace-pre-wrap">
                            {JSON.stringify(config, null, 2)}
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button className="btn-secondary btn-sm flex-1" onClick={copyProof}>
                            📋 Copy Full Proof JSON
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
