import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'

interface Props {
    sessionId: string
}

export default function ShareSession({ sessionId }: Props) {
    const [showQR, setShowQR] = useState(false)
    const url = `${window.location.origin}/session/${sessionId}`

    const copyId = () => {
        navigator.clipboard.writeText(sessionId)
        toast.success('Session ID copied!')
    }

    const copyLink = () => {
        navigator.clipboard.writeText(url)
        toast.success('Link copied!')
    }

    return (
        <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Invite Friends
            </h3>

            <div className="flex items-center gap-2">
                <code className="flex-1 input font-mono text-xs truncate bg-gray-50 dark:bg-gray-800 py-2">
                    {sessionId}
                </code>
                <button className="btn-secondary btn-sm" onClick={copyId}>
                    Copy ID
                </button>
            </div>

            <div className="flex gap-2">
                <button className="btn-primary btn-sm flex-1" onClick={copyLink}>
                    🔗 Copy Link
                </button>
                <button className="btn-secondary btn-sm" onClick={() => setShowQR(!showQR)}>
                    {showQR ? 'Hide QR' : '📱 QR Code'}
                </button>
            </div>

            {showQR && (
                <div className="flex justify-center p-4 bg-white rounded-xl border border-gray-200 dark:border-gray-700">
                    <QRCodeSVG value={url} size={180} bgColor="#ffffff" fgColor="#15803d" level="M" includeMargin />
                </div>
            )}
        </div>
    )
}
