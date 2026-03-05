import { buildPRNG, deterministicShuffle, deterministicInt } from './crypto'
import type { ActionConfig, ActionResult, UserDiceResult } from './types'

const SUITS = ['♠', '♥', '♦', '♣']
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export function computeResult(
    config: ActionConfig,
    combinedSeed: string,
    _commitments: Record<string, string>,
    _seeds: Record<string, string>,
    participantOrder: { id: string; name: string }[],
): Omit<ActionResult, 'proof' | 'computedAt'> {
    const rng = buildPRNG(combinedSeed)

    switch (config.type) {
        case 'coin': {
            return { value: rng() < 0.5 ? 'Heads' : 'Tails' }
        }

        case 'dice': {
            if (config.perUser) {
                const perUserResults: UserDiceResult[] = participantOrder.map((p) => {
                    const rolls: number[] = []
                    for (let i = 0; i < config.count; i++) {
                        rolls.push(deterministicInt(1, config.sides, rng))
                    }
                    return { participantId: p.id, participantName: p.name, rolls, revealed: false }
                })
                return { perUserResults }
            } else {
                const rolls: number[] = []
                for (let i = 0; i < config.count; i++) {
                    rolls.push(deterministicInt(1, config.sides, rng))
                }
                return { value: rolls }
            }
        }

        case 'number': {
            if (config.perUser) {
                const perUserResults: UserDiceResult[] = participantOrder.map((p) => ({
                    participantId: p.id,
                    participantName: p.name,
                    rolls: [deterministicInt(config.min, config.max, rng)],
                    revealed: false,
                }))
                return { perUserResults }
            }
            return { value: deterministicInt(config.min, config.max, rng) }
        }

        case 'wheel': {
            const totalWeight = config.options.reduce((s, o) => s + o.weight, 0)
            let pick = rng() * totalWeight
            let chosen = config.options[config.options.length - 1].label
            for (const opt of config.options) {
                pick -= opt.weight
                if (pick <= 0) {
                    chosen = opt.label
                    break
                }
            }
            return { value: chosen }
        }

        case 'picker': {
            const pool = [...config.items]
            const picked: string[] = []
            for (let i = 0; i < config.count; i++) {
                if (pool.length === 0) break
                const idx = Math.floor(rng() * pool.length)
                picked.push(pool[idx])
                if (!config.withReplacement) pool.splice(idx, 1)
            }
            return { value: picked }
        }

        case 'list-order': {
            return { value: deterministicShuffle(config.items, rng) }
        }

        case 'card-dealer': {
            const deck: string[] = []
            for (let d = 0; d < config.decks; d++) {
                for (const suit of SUITS) {
                    for (const rank of RANKS) {
                        deck.push(`${rank}${suit}`)
                    }
                }
            }
            const shuffled = deterministicShuffle(deck, rng)
            const hands: Record<string, string[]> = {}
            config.players.forEach((player, i) => {
                hands[player] = shuffled.slice(i * config.cardsPerPlayer, (i + 1) * config.cardsPerPlayer)
            })
            return { value: hands }
        }

        case 'team-generator': {
            const shuffledNames = deterministicShuffle(config.names, rng)
            const teams: string[][] = Array.from({ length: config.teamCount }, () => [])
            shuffledNames.forEach((name, i) => {
                teams[i % config.teamCount].push(name)
            })
            return { value: teams }
        }

        case 'date-picker': {
            const start = new Date(config.startDate).getTime()
            const end = new Date(config.endDate).getTime()
            const msPerDay = 86400000
            const days = Math.floor((end - start) / msPerDay)
            const picked = new Date(start + deterministicInt(0, days, rng) * msPerDay)
            return {
                value: picked.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                }),
            }
        }

        default:
            throw new Error(`Unknown action type: ${(config as ActionConfig).type}`)
    }
}
