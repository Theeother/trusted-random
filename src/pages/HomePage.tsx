import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAppStore } from '@/store/appStore'
import { useSession } from '@/hooks/useSession'

const FEATURES = [
    {
        icon: '🔐',
        title: 'Cryptographic Commitment',
        desc: 'Everyone commits to a hash before revealing — no silent rerolls possible.',
    },
    {
        icon: '🤝',
        title: 'Multi-Party Entropy',
        desc: "Final randomness is XOR of all participants' seeds. No single party controls the outcome.",
    },
    {
        icon: '✅',
        title: 'Publicly Verifiable',
        desc: 'Every result ships with a full proof. Anyone can recompute and verify independently.',
    },
    {
        icon: '⚡',
        title: 'Real-Time Sessions',
        desc: 'Live sync via Firebase. See everyone commit and reveal in real time.',
    },
]

const HOW_IT_WORKS = [
    {
        step: '1',
        icon: '🔑',
        title: 'Each person generates a secret seed',
        desc: 'Your browser generates 32 random bytes using the Web Crypto API. This is your private seed — nobody else sees it yet.',
    },
    {
        step: '2',
        icon: '🔒',
        title: 'Everyone commits a hash',
        desc: 'You publish SHA-256(seed) — a fingerprint. Everyone can see you committed, but the seed stays hidden until the next step.',
    },
    {
        step: '3',
        icon: '🌐',
        title: 'All seeds are revealed publicly',
        desc: 'Once everyone committed, seeds are revealed. Anyone can verify SHA-256(seed) matches the earlier commitment — no cheating possible.',
    },
    {
        step: '4',
        icon: '⚡',
        title: 'Result computed deterministically',
        desc: 'All seeds are XOR-combined into one master seed, then fed into Mulberry32 PRNG. Every client computes the exact same result independently.',
    },
]

const MODULE_ICONS = ['🎴', '🎲', '🔢', '🎡', '🎯', '📋', '🃏', '👥', '📅']

export default function HomePage() {
    const { userName, setUserName } = useAppStore()
    const { create, join } = useSession()

    const [nameInput, setNameInput] = useState(userName)
    const [sessionTitle, setSessionTitle] = useState('')
    const [joinId, setJoinId] = useState('')
    const [tab, setTab] = useState<'create' | 'join'>('create')
    const [busy, setBusy] = useState(false)

    const handleName = (v: string) => {
        setNameInput(v)
        setUserName(v)
    }

    const handleCreate = async () => {
        if (!nameInput.trim()) return
        setBusy(true)
        await create(nameInput.trim(), sessionTitle.trim() || undefined)
        setBusy(false)
    }

    const handleJoin = async () => {
        if (!nameInput.trim() || !joinId.trim()) return
        setBusy(true)
        await join(joinId.trim(), nameInput.trim())
        setBusy(false)
    }

    return (
        <div className="space-y-16">
            {/* Hero */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center space-y-6 pt-8"
            >
                <div className="text-6xl">{MODULE_ICONS.join(' ')}</div>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                    Random you can <span className="text-brand-500">actually trust</span>
                </h1>
                <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
                    Cryptographically verifiable random actions for groups. No one — not even the host — can manipulate
                    results after the round starts.
                </p>
            </motion.div>

            {/* Create / Join card */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className="max-w-md mx-auto card p-6 space-y-5"
            >
                <div className="flex rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                    {(['create', 'join'] as const).map((t) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                                tab === t
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-transparent text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                        >
                            {t === 'create' ? '✨ Create Session' : '🔗 Join Session'}
                        </button>
                    ))}
                </div>

                <div className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            Your display name
                        </label>
                        <input
                            className="input"
                            placeholder="e.g. Alice"
                            value={nameInput}
                            onChange={(e) => handleName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (tab === 'create' ? handleCreate() : handleJoin())}
                            maxLength={32}
                        />
                    </div>

                    {tab === 'create' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Session name <span className="text-gray-400 font-normal">(optional)</span>
                            </label>
                            <input
                                className="input"
                                placeholder="e.g. Friday poker night"
                                value={sessionTitle}
                                onChange={(e) => setSessionTitle(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                maxLength={64}
                            />
                        </div>
                    )}

                    {tab === 'join' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Session ID
                            </label>
                            <input
                                className="input font-mono"
                                placeholder="Paste session ID here"
                                value={joinId}
                                onChange={(e) => setJoinId(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                            />
                        </div>
                    )}

                    <button
                        className="btn-primary btn-lg w-full"
                        disabled={!nameInput.trim() || (tab === 'join' && !joinId.trim()) || busy}
                        onClick={tab === 'create' ? handleCreate : handleJoin}
                    >
                        {busy ? '⏳ Connecting…' : tab === 'create' ? '✨ Create Session' : '🔗 Join Session'}
                    </button>
                </div>
            </motion.div>

            {/* Feature grid */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
                {FEATURES.map((f, i) => (
                    <div key={i} className="card p-5 space-y-2">
                        <div className="text-3xl">{f.icon}</div>
                        <h3 className="font-semibold text-sm">{f.title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
                    </div>
                ))}
            </motion.div>

            {/* How it works */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.45 }}
                className="space-y-6"
            >
                <h2 className="text-2xl font-bold text-center">How it works</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {HOW_IT_WORKS.map((s) => (
                        <div key={s.step} className="card p-5 space-y-3 relative">
                            <span className="absolute top-4 right-4 text-xs font-bold text-brand-400 bg-brand-50 dark:bg-brand-950/30 px-2 py-0.5 rounded-full">
                                Step {s.step}
                            </span>
                            <div className="text-3xl">{s.icon}</div>
                            <h3 className="font-semibold text-sm pr-10">{s.title}</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </motion.div>
        </div>
    )
}
