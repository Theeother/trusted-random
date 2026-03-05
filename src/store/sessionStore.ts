import { create } from 'zustand'
import type { Session } from '@/lib/types'

interface SessionState {
    session: Session | null
    loading: boolean
    error: string | null

    // My pending commitment for the current action
    mySeed: string | null
    myHash: string | null

    setSession: (s: Session | null) => void
    setLoading: (v: boolean) => void
    setError: (e: string | null) => void
    setMySeed: (seed: string, hash: string) => void
    clearMySeed: () => void
}

export const useSessionStore = create<SessionState>((set) => ({
    session: null,
    loading: false,
    error: null,
    mySeed: null,
    myHash: null,

    setSession: (s) => set({ session: s }),
    setLoading: (v) => set({ loading: v }),
    setError: (e) => set({ error: e }),
    setMySeed: (seed, hash) => set({ mySeed: seed, myHash: hash }),
    clearMySeed: () => set({ mySeed: null, myHash: null }),
}))
