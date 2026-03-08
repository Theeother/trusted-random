import { ref, set, get, update, push, onValue, off, serverTimestamp, onDisconnect, remove } from 'firebase/database'
import { db } from './firebase'
import type { Session, Participant, ActionConfig, Commitment, Reveal, ActionResult, SessionStatus } from './types'

const SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

// ── Session lifecycle ─────────────────────────────────────────────────────────

export async function createSession(hostId: string, hostName: string, sessionTitle?: string): Promise<string> {
    const sessionRef = push(ref(db, 'sessions'))
    const sessionId = sessionRef.key!
    const now = Date.now()

    const host: Participant = {
        id: hostId,
        name: hostName,
        isHost: true,
        joinedAt: now,
        online: true,
    }

    const session: Omit<Session, 'id'> = {
        hostId,
        ...(sessionTitle?.trim() ? { name: sessionTitle.trim() } : {}),
        createdAt: now,
        expiresAt: now + SESSION_TTL_MS,
        status: 'lobby',
        participants: { [hostId]: host },
        history: [],
    }

    await set(sessionRef, session)
    return sessionId
}

export async function joinSession(sessionId: string, userId: string, userName: string, role: 'participant' | 'spectator' = 'participant'): Promise<void> {
    const participantRef = ref(db, `sessions/${sessionId}/participants/${userId}`)

    // Preserve existing host status — calling joinSession on a session you
    // created must not strip your isHost flag.
    const existing = await get(participantRef)
    const existingIsHost: boolean = existing.exists() ? (existing.val().isHost ?? false) : false

    const participant: Participant = {
        id: userId,
        name: userName,
        isHost: existingIsHost,
        role: existingIsHost ? 'participant' : role,
        joinedAt: Date.now(),
        online: true,
    }
    await set(participantRef, participant)

    // Mark offline on disconnect
    const onlineRef = ref(db, `sessions/${sessionId}/participants/${userId}/online`)
    onDisconnect(onlineRef).set(false)
}

export async function leaveSession(sessionId: string, userId: string): Promise<void> {
    const onlineRef = ref(db, `sessions/${sessionId}/participants/${userId}/online`)
    await set(onlineRef, false)
}

export async function markUserOnline(sessionId: string, userId: string): Promise<void> {
    const onlineRef = ref(db, `sessions/${sessionId}/participants/${userId}/online`)
    await set(onlineRef, true)
    onDisconnect(onlineRef).set(false)
}

export async function getSession(sessionId: string): Promise<Session | null> {
    const snap = await get(ref(db, `sessions/${sessionId}`))
    if (!snap.exists()) return null
    return { id: sessionId, ...snap.val() } as Session
}

// ── Real-time listener ────────────────────────────────────────────────────────

export function subscribeToSession(sessionId: string, callback: (session: Session | null) => void): () => void {
    const sessionRef = ref(db, `sessions/${sessionId}`)
    const handler = onValue(sessionRef, (snap) => {
        if (!snap.exists()) {
            callback(null)
            return
        }
        callback({ id: sessionId, ...snap.val() } as Session)
    })
    return () => off(sessionRef, 'value', handler)
}

// ── Status transitions ────────────────────────────────────────────────────────

export async function setSessionStatus(sessionId: string, status: SessionStatus): Promise<void> {
    await update(ref(db, `sessions/${sessionId}`), { status })
}

// ── Action lifecycle ──────────────────────────────────────────────────────────

export async function startAction(sessionId: string, config: ActionConfig): Promise<string> {
    const actionRef = push(ref(db, `sessions/${sessionId}/history`))
    const actionId = actionRef.key!
    await update(ref(db, `sessions/${sessionId}`), {
        status: 'committing',
        currentAction: {
            id: actionId,
            config,
            commitments: {},
            reveals: {},
        },
    })
    return actionId
}

export async function submitCommitment(sessionId: string, userId: string, commitment: Commitment): Promise<void> {
    await set(ref(db, `sessions/${sessionId}/currentAction/commitments/${userId}`), commitment)
}

export async function submitReveal(sessionId: string, userId: string, reveal: Reveal): Promise<void> {
    await set(ref(db, `sessions/${sessionId}/currentAction/reveals/${userId}`), reveal)
}

export async function setActionResult(sessionId: string, result: ActionResult, config: ActionConfig): Promise<void> {
    const historyId = (await get(ref(db, `sessions/${sessionId}/currentAction/id`))).val()
    await update(ref(db, `sessions/${sessionId}`), {
        status: 'result',
        'currentAction/result': result,
    })
    // Write to history
    if (historyId) {
        await set(ref(db, `sessions/${sessionId}/history/${historyId}`), {
            id: historyId,
            config,
            result,
            completedAt: Date.now(),
        })
    }
}

export async function revealUserResult(sessionId: string, userId: string): Promise<void> {
    await set(ref(db, `sessions/${sessionId}/currentAction/revealedUsers/${userId}`), true)
}

export async function resetToLobby(sessionId: string): Promise<void> {
    await update(ref(db, `sessions/${sessionId}`), {
        status: 'lobby',
        currentAction: null,
    })
}

export async function deleteSession(sessionId: string): Promise<void> {
    await remove(ref(db, `sessions/${sessionId}`))
}

// ── Server timestamp helper ───────────────────────────────────────────────────

export { serverTimestamp }
