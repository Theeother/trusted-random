/**
 * TrustedRandom — Cryptographic Trust Engine
 *
 * Protocol:
 *  1. Each participant generates a cryptographically secure random seed (32 bytes).
 *  2. They commit to it by publishing SHA-256(seed) — the hash.
 *  3. After ALL participants have committed, everyone reveals their seed.
 *  4. The combined seed = XOR of all revealed seeds.
 *  5. The result is computed deterministically from the combined seed.
 *  6. Anyone can verify: SHA-256(revealed_seed) === committed_hash.
 */

/** Generate a cryptographically secure random seed (32 random bytes → hex string). */
export function generateSeed(): string {
    const bytes = new Uint8Array(32)
    crypto.getRandomValues(bytes)
    return bufToHex(bytes)
}

/** Compute SHA-256 hash of a hex seed string. Returns hex string. */
export async function hashSeed(seedHex: string): Promise<string> {
    const data = hexToBuf(seedHex)
    // Cast to ArrayBuffer to satisfy TypeScript's strict BufferSource requirement
    const hashBuf = await crypto.subtle.digest('SHA-256', data.buffer as ArrayBuffer)
    return bufToHex(new Uint8Array(hashBuf))
}

/** XOR-combine an array of hex seeds into one combined seed. */
export function combineSeeds(seeds: string[]): string {
    if (seeds.length === 0) throw new Error('No seeds to combine')
    const bytes = seeds.map(hexToBuf)
    const len = bytes[0].length
    const combined = new Uint8Array(len)
    for (const b of bytes) {
        for (let i = 0; i < len; i++) {
            combined[i] ^= b[i]
        }
    }
    return bufToHex(combined)
}

/** Verify that SHA-256(revealedSeed) === committedHash. */
export async function verifySeed(revealedSeed: string, committedHash: string): Promise<boolean> {
    const computed = await hashSeed(revealedSeed)
    return computed === committedHash
}

/**
 * Mulberry32 — fast, deterministic PRNG seeded from a 32-bit integer.
 * Returns a function that produces numbers in [0, 1).
 */
export function mulberry32(seed: number): () => number {
    return function () {
        seed |= 0
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

/**
 * Build a seeded PRNG from a hex seed string.
 * We fold all 32 bytes into a single 32-bit integer via XOR + mixing.
 */
export function buildPRNG(combinedSeedHex: string): () => number {
    const bytes = hexToBuf(combinedSeedHex)
    let seed32 = 0
    // Fold 32 bytes into 4 groups of 8, XOR-reduce
    for (let i = 0; i < bytes.length; i += 4) {
        const word = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0
        seed32 ^= word
    }
    return mulberry32(seed32 === 0 ? 0xdeadbeef : seed32)
}

/**
 * Deterministic Fisher-Yates shuffle using our PRNG.
 * Returns a new shuffled array (does not mutate input).
 */
export function deterministicShuffle<T>(arr: T[], rng: () => number): T[] {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
}

/**
 * Pick a deterministic integer in [min, max] inclusive.
 */
export function deterministicInt(min: number, max: number, rng: () => number): number {
    return min + Math.floor(rng() * (max - min + 1))
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function bufToHex(buf: Uint8Array): string {
    return Array.from(buf)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
}

function hexToBuf(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2)
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16)
    }
    return bytes
}
