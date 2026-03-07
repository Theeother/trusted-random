import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const LINKEDIN_URL = import.meta.env.VITE_LINKEDIN_URL
const GITHUB_URL = import.meta.env.VITE_GITHUB_URL
const EMAIL = import.meta.env.VITE_EMAIL

interface Props {
    open: boolean
    onClose: () => void
}

export default function ContactModal({ open, onClose }: Props) {
    const [name, setName] = useState('')
    const [message, setMessage] = useState('')
    const [sent, setSent] = useState(false)

    const handleSend = () => {
        if (!message.trim()) return
        const subject = encodeURIComponent('TrustedRandom feedback')
        const body = encodeURIComponent(`From: ${name.trim() || 'Anonymous'}\n\n${message.trim()}`)
        window.open(`mailto:${EMAIL}?subject=${subject}&body=${body}`, '_blank')
        setSent(true)
    }

    const handleClose = () => {
        onClose()
        // Reset after animation finishes
        setTimeout(() => { setName(''); setMessage(''); setSent(false) }, 300)
    }

    return (
        <AnimatePresence>
            {open && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        key="backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
                        onClick={handleClose}
                    />

                    {/* Panel */}
                    <motion.div
                        key="panel"
                        initial={{ opacity: 0, scale: 0.95, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 16 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
                    >
                        <div
                            className="card w-full max-w-md p-6 space-y-5 pointer-events-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold">Get in touch</h2>
                                <button
                                    onClick={handleClose}
                                    className="btn-ghost p-1.5 rounded-lg text-lg leading-none"
                                    aria-label="Close"
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Social links */}
                            <div className="flex gap-3">
                                <a
                                    href={LINKEDIN_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 flex items-center justify-center gap-2 btn-secondary btn-sm"
                                >
                                    <span>🔗</span> LinkedIn
                                </a>
                                <a
                                    href={GITHUB_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 flex items-center justify-center gap-2 btn-secondary btn-sm"
                                >
                                    <span>🐙</span> GitHub
                                </a>
                            </div>

                            <hr className="border-gray-200 dark:border-gray-700" />

                            {sent ? (
                                <div className="text-center space-y-2 py-4">
                                    <div className="text-3xl">🎉</div>
                                    <p className="font-semibold">Thanks for reaching out!</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Your email client should have opened. You can also reach me directly at{' '}
                                        <a href={`mailto:${EMAIL}`} className="text-brand-500 underline">{EMAIL}</a>.
                                    </p>
                                    <button onClick={handleClose} className="btn-primary btn-sm mt-2">
                                        Close
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Send feedback, report a bug, or just say hi.
                                    </p>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                            Your name <span className="text-gray-400">(optional)</span>
                                        </label>
                                        <input
                                            className="input"
                                            placeholder="Alice"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                            Message
                                        </label>
                                        <textarea
                                            className="input min-h-[100px] resize-none"
                                            placeholder="Your feedback…"
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                        />
                                    </div>
                                    <button
                                        onClick={handleSend}
                                        disabled={!message.trim()}
                                        className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        ✉️ Send feedback
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}

