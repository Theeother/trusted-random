import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AppState {
    // Persistent user identity
    userId: string
    userName: string
    darkMode: boolean

    // Actions
    setUserName: (name: string) => void
    setDarkMode: (dark: boolean) => void
}

function generateUserId(): string {
    return 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            userId: generateUserId(),
            userName: '',
            darkMode: true,

            setUserName: (name) => set({ userName: name }),
            setDarkMode: (dark) => set({ darkMode: dark }),
        }),
        {
            name: 'trusted-random-app',
            partialize: (state) => ({
                userId: state.userId,
                userName: state.userName,
                darkMode: state.darkMode,
            }),
        },
    ),
)
