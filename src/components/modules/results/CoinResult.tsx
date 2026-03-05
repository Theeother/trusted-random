import { motion } from 'framer-motion'

interface Props {
    value: string
}

export default function CoinResult({ value }: Props) {
    const isHeads = value === 'Heads'
    return (
        <div className="text-center space-y-4">
            <motion.div
                initial={{ rotateY: 0 }}
                animate={{ rotateY: [0, 720, 1080] }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                className="inline-block text-8xl"
            >
                {isHeads ? '🪙' : '🎭'}
            </motion.div>
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, duration: 0.4 }}
            >
                <div className={`text-5xl font-extrabold ${isHeads ? 'text-yellow-500' : 'text-blue-500'}`}>
                    {value}
                </div>
            </motion.div>
        </div>
    )
}
