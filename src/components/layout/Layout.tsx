import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/store/appStore'

interface Props {
    children: ReactNode
}

export default function Layout({ children }: Props) {
    const { darkMode, setDarkMode } = useAppStore()

    return (
        <div className="min-h-screen flex flex-col">
            <header className="sticky top-0 z-50 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
                <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                        <span className="text-2xl">🎲</span>
                        <span className="font-bold text-lg tracking-tight">
                            Trusted<span className="text-brand-500">Random</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 dark:text-gray-600 hidden sm:block">
                            Cryptographically fair
                        </span>
                        <button
                            onClick={() => setDarkMode(!darkMode)}
                            className="btn-ghost p-2 rounded-lg text-lg"
                            aria-label="Toggle dark mode"
                        >
                            {darkMode ? '☀️' : '🌙'}
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">{children}</main>

            <footer className="border-t border-gray-200 dark:border-gray-800 py-4">
                <div className="max-w-6xl mx-auto px-4 text-center text-xs text-gray-400 dark:text-gray-600">
                    TrustedRandom — All results are cryptographically verifiable. No server controls your outcome. 🔐
                </div>
            </footer>
        </div>
    )
}
