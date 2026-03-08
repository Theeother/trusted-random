import { useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAppStore } from '@/store/appStore'
import { useSessionStore } from '@/store/sessionStore'
import {
    createSession,
    joinSession,
    leaveSession,
    markUserOnline,
    subscribeToSession,
    setSessionStatus,
    startAction,
    submitCommitment,
    submitReveal,
    setActionResult,
    resetToLobby,
} from '@/lib/sessionService'
import { generateSeed, hashSeed, combineSeeds, verifySeed } from '@/lib/crypto'
import { computeResult } from '@/lib/resultEngine'
import type { ActionConfig } from '@/lib/types'

export function useSession(sessionId?: string) {
    const { userId } = useAppStore()
    const { session, mySeed, myHash, setSession, setLoading, setError, setMySeed, clearMySeed } = useSessionStore()
    const navigate = useNavigate()

    // Subscribe to real-time session updates
    useEffect(() => {
        if (!sessionId) return
        setLoading(true)
        // Re-mark online on every (re)mount — this fixes React StrictMode's
        // double-invoke where the cleanup calls leaveSession (online→false)
        // and the remount needs to restore online→true.
        markUserOnline(sessionId, userId).catch(() => {})
        const unsub = subscribeToSession(sessionId, (s) => {
            setSession(s)
            setLoading(false)
            if (!s) setError('Session not found or expired.')
        })
        return () => {
            unsub()
            leaveSession(sessionId, userId)
        }
    }, [sessionId, userId, setSession, setLoading, setError])

    const computeAndSaveResult = useCallback(async () => {
        if (!session?.currentAction) return
        const { commitments, reveals, config } = session.currentAction

        // Verify all seeds
        for (const [uid, reveal] of Object.entries(reveals)) {
            const commitment = commitments[uid]
            if (!commitment) continue
            const ok = await verifySeed(reveal.seed, commitment.hash)
            if (!ok) {
                toast.error(`⚠️ Verification failed for participant ${uid}! Seed doesn't match commitment.`)
            }
        }

        const seedList = Object.values(reveals).map((r) => r.seed)
        const combinedSeed = combineSeeds(seedList)

        const participantOrder = Object.values(session.participants).map((p) => ({
            id: p.id,
            name: p.name,
        }))

        const partial = computeResult(
            config,
            combinedSeed,
            Object.fromEntries(Object.entries(commitments).map(([k, v]) => [k, v.hash])),
            Object.fromEntries(Object.entries(reveals).map(([k, v]) => [k, v.seed])),
            participantOrder,
        )

        const result = {
            ...partial,
            proof: {
                commitments: Object.fromEntries(Object.entries(commitments).map(([k, v]) => [k, v.hash])),
                seeds: Object.fromEntries(Object.entries(reveals).map(([k, v]) => [k, v.seed])),
                combinedSeed,
                verifiedAt: Date.now(),
            },
            computedAt: Date.now(),
        }

        await setActionResult(session.id, result, config)
        clearMySeed()
    }, [session, clearMySeed])

    // Auto-advance: when all participants have committed → move to revealing
    useEffect(() => {
        if (!session || session.status !== 'committing') return
        if (!session.currentAction) return
        const activeIds = Object.keys(session.participants).filter(
            (id) => session.participants[id].online !== false && session.participants[id].role !== 'spectator'
        )
        const committed = Object.keys(session.currentAction.commitments || {})
        if (activeIds.length > 0 && activeIds.every((id) => committed.includes(id))) {
            if (session.participants[userId]?.isHost) {
                setSessionStatus(session.id, 'revealing')
            }
        }
    }, [session, userId])

    // Auto-advance: when all participants have revealed → compute result
    useEffect(() => {
        if (!session || session.status !== 'revealing') return
        if (!session.currentAction) return
        const activeIds = Object.keys(session.participants).filter(
            (id) => session.participants[id].online !== false && session.participants[id].role !== 'spectator'
        )
        const revealed = Object.keys(session.currentAction.reveals || {})
        if (activeIds.length > 0 && activeIds.every((id) => revealed.includes(id))) {
            if (session.participants[userId]?.isHost) {
                computeAndSaveResult()
            }
        }
    }, [session, userId, computeAndSaveResult])

    // ── Public API ──────────────────────────────────────────────────────────────

    const create = useCallback(
        async (name: string, sessionTitle?: string) => {
            try {
                const id = await createSession(userId, name, sessionTitle)
                navigate(`/session/${id}`)
            } catch (e) {
                toast.error('Failed to create session')
            }
        },
        [userId, navigate],
    )

    const join = useCallback(
        async (sessionId: string, name: string) => {
            try {
                await joinSession(sessionId, userId, name)
                navigate(`/session/${sessionId}`)
            } catch (e) {
                toast.error('Failed to join session')
            }
        },
        [userId, navigate],
    )

    const launchAction = useCallback(
        async (config: ActionConfig) => {
            if (!session) return
            await startAction(session.id, config)
        },
        [session],
    )

    const commit = useCallback(async () => {
        if (!session) return
        const seed = generateSeed()
        const hash = await hashSeed(seed)
        setMySeed(seed, hash)
        await submitCommitment(session.id, userId, { hash, submittedAt: Date.now() })
        toast.success('🔒 Commitment submitted!')
    }, [session, userId, setMySeed])

    const reveal = useCallback(async () => {
        if (!session || !mySeed) return
        await submitReveal(session.id, userId, { seed: mySeed, submittedAt: Date.now() })
        toast.success('🔓 Seed revealed!')
    }, [session, userId, mySeed])

    const reset = useCallback(async () => {
        if (!session) return
        clearMySeed()
        await resetToLobby(session.id)
    }, [session, clearMySeed])

    const isHost = session?.participants?.[userId]?.isHost ?? false
    const myParticipant = session?.participants?.[userId]

    return {
        session,
        isHost,
        myParticipant,
        mySeed,
        myHash,
        create,
        join,
        launchAction,
        commit,
        reveal,
        reset,
    }
}
