import { useRef } from 'react'
import { motion } from 'framer-motion'
import { update, ref } from 'firebase/database'
import toast from 'react-hot-toast'
import { toPng } from 'html-to-image'
import { db } from '@/lib/firebase'
import type { Session, ActionResult } from '@/lib/types'
import CoinResult from '@/components/modules/results/CoinResult'
import DiceResult from '@/components/modules/results/DiceResult'
import GenericResult from '@/components/modules/results/GenericResult'
import ProofInspector from './ProofInspector'

interface Props {
    session: Session
    result: ActionResult
    isHost: boolean
    onReset: () => void
    onRematch?: () => void
}

const MODULE_ICONS: Record<string, string> = {
    coin: '🎴', dice: '🎲', number: '🔢', wheel: '🎡',
    picker: '🎯', 'list-order': '📋', 'card-dealer': '🃏',
    'team-generator': '👥', 'date-picker': '📅',
}

export default function ResultPanel({ session, result, isHost, onReset, onRematch }: Props) {
    const config = session.currentAction!.config
    const revealedUsers = session.currentAction?.revealedUsers ? Object.keys(session.currentAction.revealedUsers) : []
    const cardRef = useRef<HTMLDivElement>(null)

    const handleShare = async () => {
        if (!cardRef.current) return
        try {
            const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 })
            const a = document.createElement('a')
            a.download = `trustedrandom-${config.type}-${Date.now()}.png`
            a.href = dataUrl
            a.click()
            toast.success('📸 Result card saved!')
        } catch {
            toast.error('Failed to generate image')
        }
    }

    const handleRevealUser = async (userId: string) => {
        await update(ref(db, `sessions/${session.id}/currentAction/revealedUsers`), {
            [userId]: true,
        })
    }

    const handleCopyResult = () => {
        const lines: string[] = [`TrustedRandom — ${config.type.replace('-', ' ')} result`]
        if (result.value !== undefined) {
            lines.push(typeof result.value === 'object' ? JSON.stringify(result.value, null, 2) : String(result.value))
        }
        if (result.perUserResults) {
            result.perUserResults.forEach((r) => {
                lines.push(`${r.participantName}: ${r.rolls.join(', ')}`)
            })
        }
        lines.push(`\nVerify at: ${window.location.href}`)
        navigator.clipboard.writeText(lines.join('\n'))
        toast.success('Result copied to clipboard!')
    }

    const renderResult = () => {
        if (config.type === 'coin') {
            return <CoinResult value={result.value as string} />
        }
        if (config.type === 'dice') {
            return (
                <DiceResult
                    value={result.value as number[] | undefined}
                    perUserResults={result.perUserResults}
                    sides={(config as { sides: number }).sides}
                    isHost={isHost}
                    sessionId={session.id}
                    onRevealUser={handleRevealUser}
                    revealedUsers={revealedUsers}
                    revealMode={(config as { revealMode?: 'simultaneous' | 'sequential' }).revealMode}
                />
            )
        }
        if (config.type === 'number' && config.perUser && result.perUserResults) {
            return (
                <div className="space-y-3">
                    {result.perUserResults.map((r) => (
                        <div key={r.participantId} className="flex items-center justify-between card p-3">
                            <span className="font-medium">{r.participantName}</span>
                            <span className="text-3xl font-extrabold text-brand-500">{r.rolls[0]}</span>
                        </div>
                    ))}
                </div>
            )
        }
        return (
            <GenericResult
                config={config}
                result={result}
                isHost={isHost}
                onRevealUser={handleRevealUser}
                revealedUsers={revealedUsers}
            />
        )
    }

    return (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <div className="card p-6 space-y-6">
                <div className="text-center">
                    <motion.div
                        initial={{ y: -8, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="inline-block badge-green text-sm mb-3"
                    >
                        ✅ Result Computed
                    </motion.div>
                    <h2 className="text-xl font-bold capitalize">{config.type.replace('-', ' ')} Result</h2>
                </div>

                <div className="py-4">{renderResult()}</div>

                <div className="flex gap-2 flex-wrap">
                    <button className="btn-ghost btn-sm flex-1" onClick={handleCopyResult}>
                        📋 Copy Result
                    </button>
                    <button className="btn-ghost btn-sm flex-1" onClick={handleShare}>
                        📸 Share Card
                    </button>
                    {isHost && (
                        <>
                            {onRematch && (
                                <button className="btn-secondary btn-sm flex-1" onClick={onRematch}>
                                    🔁 Rematch
                                </button>
                            )}
                            <button className="btn-primary btn-sm flex-1" onClick={onReset}>
                                🔄 New Round
                            </button>
                        </>
                    )}
                </div>
                {!isHost && <p className="text-center text-xs text-gray-400">Waiting for host to start next round…</p>}
            </div>

            <ProofInspector result={result} participants={session.participants} config={config} />

            {/* Hidden share card captured by html-to-image */}
            <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none" aria-hidden="true">
                <div
                    ref={cardRef}
                    style={{ width: 480, background: '#fff', borderRadius: 16, padding: 32, fontFamily: 'sans-serif' }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                        <span style={{ fontSize: 36 }}>{MODULE_ICONS[config.type] ?? '🎲'}</span>
                        <div>
                            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 1 }}>TrustedRandom</div>
                            <div style={{ fontSize: 20, fontWeight: 700, textTransform: 'capitalize' }}>{config.type.replace('-', ' ')} Result</div>
                        </div>
                    </div>
                    <div style={{ background: '#f0fdf4', borderRadius: 12, padding: '20px 24px', textAlign: 'center', marginBottom: 20 }}>
                        <div style={{ fontSize: 36, fontWeight: 800, color: '#16a34a' }}>
                            {result.value !== undefined
                                ? (Array.isArray(result.value) ? (result.value as unknown[]).join(', ') : String(result.value))
                                : result.perUserResults ? 'Per-user results' : '—'}
                        </div>
                        <div style={{ fontSize: 12, color: '#22c55e', marginTop: 4 }}>✅ Cryptographically verified</div>
                    </div>
                    <div style={{ fontSize: 11, color: '#9ca3af', wordBreak: 'break-all', marginBottom: 8 }}>
                        <strong>Combined seed:</strong> {result.proof.combinedSeed.slice(0, 32)}…
                    </div>
                    <div style={{ fontSize: 11, color: '#d1d5db' }}>trustedrandom.app/verify</div>
                </div>
            </div>
        </motion.div>
    )
}
