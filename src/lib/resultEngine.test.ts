import { describe, it, expect } from 'vitest'
import { computeResult } from './resultEngine'

// Fixed seed for reproducible tests
const SEED = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2'
const PARTICIPANTS = [
    { id: 'u1', name: 'Alice' },
    { id: 'u2', name: 'Bob' },
]

// ── coin ──────────────────────────────────────────────────────────────────────

describe('computeResult — coin', () => {
    it('returns Heads or Tails', () => {
        const r = computeResult({ type: 'coin' }, SEED, {}, {}, [])
        expect(['Heads', 'Tails']).toContain(r.value)
    })

    it('is deterministic with the same seed', () => {
        const r1 = computeResult({ type: 'coin' }, SEED, {}, {}, [])
        const r2 = computeResult({ type: 'coin' }, SEED, {}, {}, [])
        expect(r1.value).toBe(r2.value)
    })

    it('different seeds can produce different outcomes', () => {
        // Use seeds that differ in the high byte so they fold to distinct 32-bit integers
        const seeds = Array.from({ length: 16 }, (_, i) =>
            i.toString(16).padStart(2, '0') + '00'.repeat(31),
        )
        const results = seeds.map((s) => computeResult({ type: 'coin' }, s, {}, {}, []).value)
        expect(new Set(results).size).toBeGreaterThan(1)
    })
})

// ── dice (shared) ─────────────────────────────────────────────────────────────

describe('computeResult — dice (shared rolls)', () => {
    const config = { type: 'dice' as const, sides: 6, count: 3, perUser: false, revealMode: 'simultaneous' as const }

    it('returns an array of rolls', () => {
        const r = computeResult(config, SEED, {}, {}, [])
        expect(Array.isArray(r.value)).toBe(true)
        expect((r.value as number[]).length).toBe(3)
    })

    it('all rolls are in [1, sides]', () => {
        const rolls = computeResult(config, SEED, {}, {}, []).value as number[]
        for (const roll of rolls) {
            expect(roll).toBeGreaterThanOrEqual(1)
            expect(roll).toBeLessThanOrEqual(6)
        }
    })

    it('is deterministic', () => {
        const r1 = computeResult(config, SEED, {}, {}, []).value
        const r2 = computeResult(config, SEED, {}, {}, []).value
        expect(r1).toEqual(r2)
    })
})

// ── dice (per-user) ───────────────────────────────────────────────────────────

describe('computeResult — dice (per-user)', () => {
    const config = { type: 'dice' as const, sides: 20, count: 2, perUser: true, revealMode: 'simultaneous' as const }

    it('returns perUserResults with one entry per participant', () => {
        const r = computeResult(config, SEED, {}, {}, PARTICIPANTS)
        expect(r.perUserResults).toHaveLength(2)
    })

    it('each entry has the correct participant id/name and roll count', () => {
        const r = computeResult(config, SEED, {}, {}, PARTICIPANTS)
        r.perUserResults!.forEach((entry, i) => {
            expect(entry.participantId).toBe(PARTICIPANTS[i].id)
            expect(entry.participantName).toBe(PARTICIPANTS[i].name)
            expect(entry.rolls).toHaveLength(2)
            entry.rolls.forEach((v) => {
                expect(v).toBeGreaterThanOrEqual(1)
                expect(v).toBeLessThanOrEqual(20)
            })
        })
    })
})

// ── number ────────────────────────────────────────────────────────────────────

describe('computeResult — number (shared)', () => {
    const config = { type: 'number' as const, min: 10, max: 99, perUser: false }

    it('returns a number within [min, max]', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as number
        expect(v).toBeGreaterThanOrEqual(10)
        expect(v).toBeLessThanOrEqual(99)
        expect(Number.isInteger(v)).toBe(true)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toBe(v2)
    })
})

describe('computeResult — number (per-user)', () => {
    const config = { type: 'number' as const, min: 1, max: 100, perUser: true }

    it('returns perUserResults with values in [min, max]', () => {
        const r = computeResult(config, SEED, {}, {}, PARTICIPANTS)
        r.perUserResults!.forEach((entry) => {
            expect(entry.rolls[0]).toBeGreaterThanOrEqual(1)
            expect(entry.rolls[0]).toBeLessThanOrEqual(100)
        })
    })
})

// ── wheel ─────────────────────────────────────────────────────────────────────

describe('computeResult — wheel', () => {
    const config = {
        type: 'wheel' as const,
        options: [
            { label: 'Red', weight: 1 },
            { label: 'Green', weight: 1 },
            { label: 'Blue', weight: 1 },
        ],
    }

    it('returns one of the option labels', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as string
        expect(['Red', 'Green', 'Blue']).toContain(v)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toBe(v2)
    })

    it('always picks the only option when weight is exclusive', () => {
        const single = { type: 'wheel' as const, options: [{ label: 'Only', weight: 10 }] }
        expect(computeResult(single, SEED, {}, {}, []).value).toBe('Only')
    })
})

// ── picker ────────────────────────────────────────────────────────────────────

describe('computeResult — picker', () => {
    const items = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']

    it('picks the correct count without replacement', () => {
        const config = { type: 'picker' as const, items, count: 3, withReplacement: false }
        const v = computeResult(config, SEED, {}, {}, []).value as string[]
        expect(v).toHaveLength(3)
        // No duplicates when withReplacement is false
        expect(new Set(v).size).toBe(3)
        v.forEach((item) => expect(items).toContain(item))
    })

    it('can produce duplicates with replacement', () => {
        const config = { type: 'picker' as const, items: ['X'], count: 5, withReplacement: true }
        const v = computeResult(config, SEED, {}, {}, []).value as string[]
        expect(v).toHaveLength(5)
        v.forEach((item) => expect(item).toBe('X'))
    })

    it('is deterministic', () => {
        const config = { type: 'picker' as const, items, count: 2, withReplacement: false }
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toEqual(v2)
    })
})

// ── list-order ────────────────────────────────────────────────────────────────

describe('computeResult — list-order', () => {
    const items = ['Alice', 'Bob', 'Carol', 'Dave']
    const config = { type: 'list-order' as const, items }

    it('returns a permutation of the input items', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as string[]
        expect([...v].sort()).toEqual([...items].sort())
    })

    it('does not mutate original items', () => {
        const copy = [...items]
        computeResult(config, SEED, {}, {}, [])
        expect(items).toEqual(copy)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toEqual(v2)
    })
})

// ── card-dealer ───────────────────────────────────────────────────────────────

describe('computeResult — card-dealer', () => {
    const config = {
        type: 'card-dealer' as const,
        decks: 1,
        cardsPerPlayer: 5,
        players: ['Alice', 'Bob'],
    }

    it('deals the correct number of cards to each player', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as Record<string, string[]>
        expect(v['Alice']).toHaveLength(5)
        expect(v['Bob']).toHaveLength(5)
    })

    it('no card is dealt twice (no duplicates across hands)', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as Record<string, string[]>
        const all = Object.values(v).flat()
        expect(new Set(all).size).toBe(all.length)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toEqual(v2)
    })
})

// ── team-generator ────────────────────────────────────────────────────────────

describe('computeResult — team-generator', () => {
    const config = {
        type: 'team-generator' as const,
        names: ['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank'],
        teamCount: 2,
    }

    it('assigns every participant to exactly one team', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as string[][]
        const all = v.flat()
        expect(all.sort()).toEqual([...config.names].sort())
    })

    it('creates the correct number of teams', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as string[][]
        expect(v).toHaveLength(2)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toEqual(v2)
    })
})

// ── date-picker ───────────────────────────────────────────────────────────────

describe('computeResult — date-picker', () => {
    const config = {
        type: 'date-picker' as const,
        startDate: '2025-01-01',
        endDate: '2025-12-31',
    }

    it('returns a non-empty string', () => {
        const v = computeResult(config, SEED, {}, {}, []).value as string
        expect(typeof v).toBe('string')
        expect(v.length).toBeGreaterThan(0)
    })

    it('is deterministic', () => {
        const v1 = computeResult(config, SEED, {}, {}, []).value
        const v2 = computeResult(config, SEED, {}, {}, []).value
        expect(v1).toBe(v2)
    })

    it('throws on an unknown action type', () => {
        expect(() => computeResult({ type: 'unknown' } as any, SEED, {}, {}, [])).toThrow()
    })
})

