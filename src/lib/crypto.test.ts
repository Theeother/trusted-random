import { describe, it, expect } from 'vitest'
import {
    generateSeed,
    hashSeed,
    combineSeeds,
    verifySeed,
    mulberry32,
    buildPRNG,
    deterministicShuffle,
    deterministicInt,
} from './crypto'

// ── generateSeed ──────────────────────────────────────────────────────────────

describe('generateSeed', () => {
    it('returns a 64-character hex string (32 bytes)', () => {
        const seed = generateSeed()
        expect(seed).toMatch(/^[0-9a-f]{64}$/)
    })

    it('produces unique seeds on each call', () => {
        const seeds = new Set(Array.from({ length: 20 }, () => generateSeed()))
        expect(seeds.size).toBe(20)
    })
})

// ── hashSeed ──────────────────────────────────────────────────────────────────

describe('hashSeed', () => {
    it('returns a 64-character hex string', async () => {
        const hash = await hashSeed('00'.repeat(32))
        expect(hash).toMatch(/^[0-9a-f]{64}$/)
    })

    it('is deterministic — same input yields same hash', async () => {
        const seed = generateSeed()
        const h1 = await hashSeed(seed)
        const h2 = await hashSeed(seed)
        expect(h1).toBe(h2)
    })

    it('known vector: SHA-256 of 32 zero bytes', async () => {
        // SHA-256(0x00 * 32) = 66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925
        const hash = await hashSeed('00'.repeat(32))
        expect(hash).toBe('66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925')
    })

    it('different seeds produce different hashes', async () => {
        const h1 = await hashSeed('aa'.repeat(32))
        const h2 = await hashSeed('bb'.repeat(32))
        expect(h1).not.toBe(h2)
    })
})

// ── combineSeeds ──────────────────────────────────────────────────────────────

describe('combineSeeds', () => {
    it('throws when given an empty array', () => {
        expect(() => combineSeeds([])).toThrow('No seeds to combine')
    })

    it('returns the seed unchanged when only one seed is provided', () => {
        const seed = 'ab'.repeat(32)
        expect(combineSeeds([seed])).toBe(seed)
    })

    it('XOR of a seed with itself is all zeros', () => {
        const seed = generateSeed()
        expect(combineSeeds([seed, seed])).toBe('00'.repeat(32))
    })

    it('is commutative — order does not matter', () => {
        const a = generateSeed()
        const b = generateSeed()
        expect(combineSeeds([a, b])).toBe(combineSeeds([b, a]))
    })

    it('is associative — grouping does not matter', () => {
        const a = generateSeed()
        const b = generateSeed()
        const c = generateSeed()
        expect(combineSeeds([a, b, c])).toBe(combineSeeds([combineSeeds([a, b]), c]))
    })

    it('returns a 64-character hex string for two seeds', () => {
        const result = combineSeeds([generateSeed(), generateSeed()])
        expect(result).toMatch(/^[0-9a-f]{64}$/)
    })
})

// ── verifySeed ────────────────────────────────────────────────────────────────

describe('verifySeed', () => {
    it('returns true when revealed seed matches committed hash', async () => {
        const seed = generateSeed()
        const hash = await hashSeed(seed)
        expect(await verifySeed(seed, hash)).toBe(true)
    })

    it('returns false when seed does not match hash', async () => {
        const seed = generateSeed()
        const hash = await hashSeed(seed)
        const tampered = generateSeed()
        expect(await verifySeed(tampered, hash)).toBe(false)
    })

    it('catches a single-byte flip in the seed', async () => {
        const seed = 'aa'.repeat(32)
        const hash = await hashSeed(seed)
        const flipped = 'ab' + 'aa'.repeat(31)
        expect(await verifySeed(flipped, hash)).toBe(false)
    })
})

// ── mulberry32 ────────────────────────────────────────────────────────────────

describe('mulberry32', () => {
    it('produces values in [0, 1)', () => {
        const rng = mulberry32(42)
        for (let i = 0; i < 1000; i++) {
            const v = rng()
            expect(v).toBeGreaterThanOrEqual(0)
            expect(v).toBeLessThan(1)
        }
    })

    it('is deterministic — same seed yields same sequence', () => {
        const rng1 = mulberry32(12345)
        const rng2 = mulberry32(12345)
        for (let i = 0; i < 20; i++) {
            expect(rng1()).toBe(rng2())
        }
    })

    it('different seeds produce different sequences', () => {
        const r1 = mulberry32(1)()
        const r2 = mulberry32(2)()
        expect(r1).not.toBe(r2)
    })
})

// ── buildPRNG ─────────────────────────────────────────────────────────────────

describe('buildPRNG', () => {
    it('returns a function producing values in [0, 1)', () => {
        const rng = buildPRNG(generateSeed())
        for (let i = 0; i < 100; i++) {
            const v = rng()
            expect(v).toBeGreaterThanOrEqual(0)
            expect(v).toBeLessThan(1)
        }
    })

    it('is deterministic — same hex seed produces same sequence', () => {
        const seed = generateSeed()
        const rng1 = buildPRNG(seed)
        const rng2 = buildPRNG(seed)
        for (let i = 0; i < 20; i++) {
            expect(rng1()).toBe(rng2())
        }
    })

    it('falls back to 0xdeadbeef for all-zero seed (no degenerate state)', () => {
        const zeroSeed = '00'.repeat(32)
        // Should not produce all-zero output
        const rng = buildPRNG(zeroSeed)
        expect(rng()).not.toBe(0)
    })

    it('different hex seeds produce different first values', () => {
        // Use seeds that differ in the high bytes so their XOR folds differ
        const v1 = buildPRNG('01' + '00'.repeat(31))()
        const v2 = buildPRNG('02' + '00'.repeat(31))()
        expect(v1).not.toBe(v2)
    })
})

// ── deterministicShuffle ──────────────────────────────────────────────────────

describe('deterministicShuffle', () => {
    it('does not mutate the original array', () => {
        const rng = mulberry32(1)
        const arr = [1, 2, 3, 4, 5]
        const copy = [...arr]
        deterministicShuffle(arr, rng)
        expect(arr).toEqual(copy)
    })

    it('returns all original elements (is a permutation)', () => {
        const rng = mulberry32(99)
        const arr = ['a', 'b', 'c', 'd', 'e']
        const result = deterministicShuffle(arr, rng)
        expect(result.sort()).toEqual([...arr].sort())
    })

    it('is deterministic — same PRNG state yields same shuffle', () => {
        const arr = [1, 2, 3, 4, 5, 6, 7, 8]
        const r1 = deterministicShuffle(arr, mulberry32(7))
        const r2 = deterministicShuffle(arr, mulberry32(7))
        expect(r1).toEqual(r2)
    })

    it('handles a single-element array', () => {
        expect(deterministicShuffle([42], mulberry32(1))).toEqual([42])
    })

    it('handles an empty array', () => {
        expect(deterministicShuffle([], mulberry32(1))).toEqual([])
    })
})

// ── deterministicInt ──────────────────────────────────────────────────────────

describe('deterministicInt', () => {
    it('always returns a value within [min, max]', () => {
        const rng = mulberry32(55)
        for (let i = 0; i < 1000; i++) {
            const v = deterministicInt(1, 6, rng)
            expect(v).toBeGreaterThanOrEqual(1)
            expect(v).toBeLessThanOrEqual(6)
        }
    })

    it('returns an integer', () => {
        const rng = mulberry32(3)
        for (let i = 0; i < 100; i++) {
            expect(Number.isInteger(deterministicInt(0, 100, rng))).toBe(true)
        }
    })

    it('returns min when min === max', () => {
        const rng = mulberry32(1)
        expect(deterministicInt(5, 5, rng)).toBe(5)
    })
})

