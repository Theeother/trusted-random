import { useParams, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSession } from '@/hooks/useSession'
import { useSessionStore } from '@/store/sessionStore'
import { useAppStore } from '@/store/appStore'
import { joinSession } from '@/lib/sessionService'
import ParticipantList from '@/components/session/ParticipantList'
import ShareSession from '@/components/session/ShareSession'
import ModulePicker from '@/components/session/ModulePicker'
import CommitPhase from '@/components/session/CommitPhase'
import RevealPhase from '@/components/session/RevealPhase'
import ResultPanel from '@/components/session/ResultPanel'
import SessionHistory from '@/components/session/SessionHistory'

export default function SessionPage() {
    const { sessionId } = useParams<{ sessionId: string }>()
    const navigate = useNavigate()
    const { userId, userName, setUserName } = useAppStore()
    const { loading, error } = useSessionStore()
    const { session, isHost, mySeed, myHash, launchAction, commit, reveal, reset } = useSession(sessionId)
    const [tab, setTab] = useState<'session' | 'history'>('session')
    const [nameInput, setNameInput] = useState(userName)
    const [joining, setJoining] = useState(false)

    // Restore name from Firebase if the user is already a participant but local store is empty
    useEffect(() => {
        if (!session || !userId) return
        const existingParticipant = session.participants?.[userId]
        if (existingParticipant?.name && !userName) {
            setUserName(existingParticipant.name)
        }
    }, [session, userId, userName, setUserName])

    // Auto-join if user already has a stored name and is not yet properly in the session.
    // We check for `.name` specifically to avoid ghost entries (e.g. {online: false})
    // that leaveSession can write before the user has ever joined a session.
    useEffect(() => {
        if (!session || !sessionId) return
        if (session.participants?.[userId]?.name) return
        if (userName) {
            joinSession(sessionId, userId, userName)
        }
    }, [session, sessionId, userId, userName])
    const isInSession = useMemo(() => {
        return !!session?.participants?.[userId]?.name && !!userName
    }, [session, userId, userName])

    if (loading) {
        return (
            <div className="flex items-center justify-center py-32">
                <div className="text-center space-y-3">
                    <div className="text-4xl animate-spin-slow">🎲</div>
                    <p className="text-gray-500">Connecting to session…</p>
                </div>
            </div>
        )
    }

    if (error || !session) {
        return (
            <div className="text-center py-32 space-y-4">
                <div className="text-5xl">❌</div>
                <h2 className="text-xl font-bold">Session not found</h2>
                <p className="text-gray-500">{error ?? 'This session may have expired.'}</p>
                <button className="btn-primary" onClick={() => navigate('/')}>
                    Go Home
                </button>
            </div>
        )
    }

    // Guest join gate — show whenever the user is not yet in the session

    if (!isInSession) {
        const handleJoin = async (role: 'participant' | 'spectator') => {
            const trimmed = nameInput.trim()
            if (!trimmed) return
            setJoining(true)
            setUserName(trimmed) // persist to appStore
            await joinSession(sessionId!, userId, trimmed, role)
            setJoining(false)
        }

        return (
            <div className="max-w-sm mx-auto py-16 space-y-6 text-center">
                <div className="text-5xl">🔗</div>
                <h2 className="text-xl font-bold">Join Session</h2>
                <p className="text-sm text-gray-500">Enter your name to participate, or watch as a spectator.</p>
                <div className="space-y-3">
                    <input
                        className="input"
                        placeholder="Your name"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleJoin('participant')
                        }}
                    />
                    <button
                        className="btn-primary btn-lg w-full"
                        disabled={!nameInput.trim() || joining}
                        onClick={() => handleJoin('participant')}
                    >
                        {joining ? '⏳ Joining…' : '🔗 Join as Participant'}
                    </button>
                    <button
                        className="btn-ghost btn-lg w-full"
                        disabled={!nameInput.trim() || joining}
                        onClick={() => handleJoin('spectator')}
                    >
                        👁 Watch as Spectator
                    </button>
                </div>
            </div>
        )
    }

    const { status, currentAction, participants, history } = session
    const historyList = history ? Object.values(history) : []
    const isSpectator = session.participants?.[userId]?.role === 'spectator'

    return (
        <div className="grid lg:grid-cols-3 gap-6">
            {/* Left sidebar */}
            <div className="lg:col-span-1 space-y-4">
                <div className="card p-4">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="font-bold">{session.name ?? 'Session'}</h2>
                        <span className={`badge ${status === 'lobby' ? 'badge-green' : 'badge-yellow'}`}>{status}</span>
                    </div>
                    <p className="text-xs text-gray-400 font-mono">{session.id}</p>
                </div>

                <ParticipantList
                    participants={participants}
                    myId={userId}
                    commitments={currentAction?.commitments}
                    reveals={currentAction?.reveals}
                />

                <ShareSession sessionId={session.id} />
            </div>

            {/* Main content */}
            <div className="lg:col-span-2 space-y-4">
                {/* Tab bar */}
                <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
                    {(['session', 'history'] as const).map((t) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                                tab === t ? 'bg-white dark:bg-gray-900 shadow-sm' : 'text-gray-500'
                            }`}
                        >
                            {t === 'session' ? '🎲 Session' : `📜 History (${historyList.length})`}
                        </button>
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {tab === 'session' ? (
                        <motion.div
                            key="session"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {/* Lobby — host picks action */}
                            {(status === 'lobby' || status === 'action-select') && isHost && (
                                <ModulePicker onLaunch={launchAction} />
                            )}
                            {(status === 'lobby' || status === 'action-select') && !isHost && (
                                <div className="card p-8 text-center space-y-3">
                                    <div className="text-5xl animate-bounce">⏳</div>
                                    <h3 className="font-semibold">Waiting for host</h3>
                                    <p className="text-sm text-gray-500">The host is selecting an action…</p>
                                </div>
                            )}

                            {/* Commit phase */}
                            {status === 'committing' && currentAction && (
                                isSpectator ? (
                                    <div className="card p-8 text-center space-y-3">
                                        <div className="text-5xl">👁</div>
                                        <h3 className="font-semibold">Watching — Commit phase</h3>
                                        <p className="text-sm text-gray-500">Participants are locking in their secret seeds.</p>
                                    </div>
                                ) : (
                                    <CommitPhase session={session} myId={userId} myHash={myHash} onCommit={commit} />
                                )
                            )}

                            {/* Reveal phase */}
                            {status === 'revealing' && currentAction && (
                                isSpectator ? (
                                    <div className="card p-8 text-center space-y-3">
                                        <div className="text-5xl">👁</div>
                                        <h3 className="font-semibold">Watching — Reveal phase</h3>
                                        <p className="text-sm text-gray-500">Participants are revealing their seeds.</p>
                                    </div>
                                ) : (
                                    <RevealPhase session={session} myId={userId} mySeed={mySeed} onReveal={reveal} />
                                )
                            )}

                            {/* Computing */}
                            {status === 'computing' && (
                                <div className="card p-8 text-center space-y-3">
                                    <div className="text-5xl animate-spin-slow">⚙️</div>
                                    <h3 className="font-semibold">Computing result…</h3>
                                    <p className="text-sm text-gray-500">Combining seeds and verifying proofs.</p>
                                </div>
                            )}

                            {/* Result */}
                            {status === 'result' && currentAction?.result && (
                                <ResultPanel
                                    session={session}
                                    result={currentAction.result}
                                    isHost={isHost}
                                    onReset={reset}
                                    onRematch={() => launchAction(currentAction.config)}
                                />
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="history"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <div className="card p-4 space-y-3">
                                <h3 className="font-bold">Session History</h3>
                                <SessionHistory history={historyList} participants={participants} />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    )
}
