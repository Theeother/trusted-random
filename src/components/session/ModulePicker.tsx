import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { ModuleType, ActionConfig } from '@/lib/types'
import CoinConfig from '@/components/modules/configs/CoinConfigForm'
import DiceConfig from '@/components/modules/configs/DiceConfigForm'
import NumberConfig from '@/components/modules/configs/NumberConfigForm'
import WheelConfig from '@/components/modules/configs/WheelConfigForm'
import PickerConfig from '@/components/modules/configs/PickerConfigForm'
import ListConfig from '@/components/modules/configs/ListOrderConfigForm'
import CardConfig from '@/components/modules/configs/CardDealerConfigForm'
import TeamConfig from '@/components/modules/configs/TeamGeneratorConfigForm'
import DateConfig from '@/components/modules/configs/DatePickerConfigForm'

interface Props {
    onLaunch: (config: ActionConfig) => void
}

const MODULES: { type: ModuleType; icon: string; label: string; desc: string }[] = [
    { type: 'coin', icon: '🎴', label: 'Coin Flip', desc: 'Heads or Tails' },
    { type: 'dice', icon: '🎲', label: 'Dice Roll', desc: 'Custom dice, per-user rolls' },
    { type: 'number', icon: '🔢', label: 'Random Number', desc: 'Pick a number in range' },
    { type: 'wheel', icon: '🎡', label: 'Spin Wheel', desc: 'Weighted custom options' },
    { type: 'picker', icon: '🎯', label: 'Random Picker', desc: 'Pick N from a list' },
    { type: 'list-order', icon: '📋', label: 'List Order', desc: 'Shuffle a list randomly' },
    { type: 'card-dealer', icon: '🃏', label: 'Card Dealer', desc: 'Deal cards from a deck' },
    { type: 'team-generator', icon: '👥', label: 'Team Generator', desc: 'Split names into teams' },
    { type: 'date-picker', icon: '📅', label: 'Date Picker', desc: 'Random date in a range' },
]

const CONFIG_FORMS: Record<ModuleType, React.ComponentType<{ onLaunch: (config: ActionConfig) => void }>> = {
    coin: CoinConfig,
    dice: DiceConfig,
    number: NumberConfig,
    wheel: WheelConfig,
    picker: PickerConfig,
    'list-order': ListConfig,
    'card-dealer': CardConfig,
    'team-generator': TeamConfig,
    'date-picker': DateConfig,
}

export default function ModulePicker({ onLaunch }: Props) {
    const [selected, setSelected] = useState<ModuleType | null>(null)

    const ConfigForm = selected ? CONFIG_FORMS[selected] : null

    return (
        <div className="space-y-4">
            <h2 className="text-lg font-bold">Choose a Random Action</h2>

            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                {MODULES.map((m) => (
                    <button
                        key={m.type}
                        onClick={() => setSelected(m.type === selected ? null : m.type)}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center ${
                            selected === m.type
                                ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30'
                                : 'border-transparent bg-gray-100 dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                    >
                        <span className="text-2xl">{m.icon}</span>
                        <span className="text-xs font-medium leading-tight">{m.label}</span>
                    </button>
                ))}
            </div>

            <AnimatePresence>
                {selected && ConfigForm && (
                    <motion.div
                        key={selected}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="card p-5"
                    >
                        <ConfigForm onLaunch={onLaunch} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
