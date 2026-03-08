import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { update, ref } from 'firebase/database'
import toast from 'react-hot-toast'
import { toPng } from 'html-to-image'
import { db } from '@/lib/firebase'
import type { Session, ActionResult, ActionConfig } from '@/lib/types'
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

const SHOW_SHARE_BUTTON = false

const MODULE_ICONS: Record<string, string> = {
    coin: '🎴', dice: '🎲', number: '🔢', wheel: '🎡',
    picker: '🎯', 'list-order': '📋', 'card-dealer': '🃏',
    'team-generator': '👥', 'date-picker': '📅',
}

function formatShareValue(config: ActionConfig, result: ActionResult): string {
    if (result.perUserResults) {
        return result.perUserResults.map((u) => `${u.participantName}: ${u.rolls.join(', ')}`).join('\n')
    }
    const v = result.value
    switch (config.type) {
        case 'coin': return String(v)
        case 'dice': return Array.isArray(v) ? (v as number[]).join(', ') : String(v)
        case 'number': return String(v)
        case 'wheel': return String(v)
        case 'picker': return (v as string[]).join(', ')
        case 'list-order': return (v as string[]).join(' → ')
        case 'card-dealer': {
            const hands = v as Record<string, string[]>
            return Object.entries(hands).map(([p, cards]) => `${p}: ${cards.join(' ')}`).join('\n')
        }
        case 'team-generator': {
            const teams = v as string[][]
            return teams.map((t, i) => `Team ${i + 1}: ${t.join(', ')}`).join('\n')
        }
        case 'date-picker': return String(v)
        default: return JSON.stringify(v)
    }
}

export default function ResultPanel({ session, result, isHost, onReset, onRematch }: Props) {
    const config = session.currentAction!.config
    const revealedUsers = session.currentAction?.revealedUsers ? Object.keys(session.currentAction.revealedUsers) : []
    const cardRef = useRef<HTMLDivElement>(null)
    const [shareImageUrl, setShareImageUrl] = useState<string | null>(null)
    const shareFilename = `trustedrandom-${config.type}-${Date.now()}.png`

    const handleShare = async () => {
        if (!cardRef.current) return
        try {
            const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 })
            setShareImageUrl(dataUrl)
        } catch {
            toast.error('Failed to generate image')
        }
    }

    const handleDownload = () => {
        if (!shareImageUrl) return
        const a = document.createElement('a')
        a.download = shareFilename
        a.href = shareImageUrl
        a.click()
        toast.success('📸 Result card saved!')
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

    const formattedValue = formatShareValue(config, result)
    const isMultiLine = formattedValue.includes('\n')

    return (
        <>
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
                    {SHOW_SHARE_BUTTON && (
                        <button className="btn-ghost btn-sm flex-1" onClick={handleShare}>
                            📸 Share Card
                        </button>
                    )}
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
                        <div style={{ fontSize: isMultiLine ? 14 : 36, fontWeight: 800, color: '#16a34a', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                            {formattedValue || '—'}
                        </div>
                        <div style={{ fontSize: 12, color: '#22c55e', marginTop: 4 }}>✅ Cryptographically verified</div>
                    </div>
                    <div style={{ fontSize: 11, color: '#9ca3af', wordBreak: 'break-all', marginBottom: 8 }}>
                        <strong>Combined seed:</strong> {result.proof.combinedSeed.slice(0, 32)}…
                    </div>
                    <div style={{ fontSize: 11, color: '#d1d5db' }}>trustedrandom.vercel.app/verify</div>
                </div>
            </div>
        </motion.div>

        {/* Share card preview modal */}
        <AnimatePresence>
            {shareImageUrl && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    onClick={() => setShareImageUrl(null)}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-4 max-w-sm w-full flex flex-col items-center gap-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none"
                            onClick={() => setShareImageUrl(null)}
                            aria-label="Close"
                        >
                            ✕
                        </button>
                        <h3 className="font-bold text-base">Share Card Preview</h3>
                        <img src={shareImageUrl} alt="Share card preview" className="rounded-xl w-full border border-gray-200 dark:border-gray-700" />
                        <button className="btn-primary w-full" onClick={handleDownload}>
                            ⬇️ Download Image
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
        </>
    )
}
