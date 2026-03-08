/**
 * POST /api/verify
 *
 * Re-runs computeResult from a given combinedSeed + config.
 * Use this to independently confirm that a proof you received is correct.
 * Optionally pass individual seeds to verify they XOR to the claimed combinedSeed.
 *
 * Body:
 * {
 *   "combinedSeed": "d4a7...",           // 64-char hex
 *   "config": { "type": "dice", ... },
 *   "participants": [...],               // optional, same as /api/random
 *   "seeds": ["a3f9...", "7c12..."]      // optional — if provided, verified against combinedSeed
 * }
 *
 * Response 200:
 * {
 *   "valid":  true,
 *   "result": { "value": [4, 2] },
 *   "seedsMatch": true   // only present when "seeds" was provided
 * }
 */

import { combineSeeds } from '../src/lib/crypto'
import { computeResult } from '../src/lib/resultEngine'
import type { ActionConfig } from '../src/lib/types'

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
}

function isHex64(s: unknown): boolean {
    return typeof s === 'string' && /^[0-9a-f]{64}$/i.test(s)
}

function validateConfig(c: unknown): c is ActionConfig {
    if (!c || typeof c !== 'object') return false
    const types = ['coin', 'dice', 'number', 'wheel', 'picker', 'list-order', 'card-dealer', 'team-generator', 'date-picker']
    return types.includes((c as { type?: unknown }).type as string)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any): Promise<void> {
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v))
    if (req.method === 'OPTIONS') { res.status(204).end(); return }
    if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed. Use POST.' }); return }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const { combinedSeed, config, seeds, participants } = body ?? {}

    // ── Validate ──────────────────────────────────────────────────────────────
    if (!isHex64(combinedSeed)) {
        res.status(400).json({ error: '"combinedSeed" must be a 64-character lowercase hex string.' })
        return
    }

    if (!validateConfig(config)) {
        res.status(400).json({ error: 'Invalid or missing "config". Must include a valid "type" field.' })
        return
    }

    // ── Optionally verify individual seeds XOR to combinedSeed ────────────────
    let seedsMatch: boolean | undefined
    if (Array.isArray(seeds) && seeds.length > 0) {
        for (const s of seeds) {
            if (!isHex64(s)) {
                res.status(400).json({ error: `Invalid seed in "seeds" array. Each must be a 64-char hex string.` })
                return
            }
        }
        try {
            const recomputed = combineSeeds(seeds)
            seedsMatch = recomputed.toLowerCase() === combinedSeed.toLowerCase()
        } catch {
            seedsMatch = false
        }
    }

    // ── Build participant list ────────────────────────────────────────────────
    const participantOrder: { id: string; name: string }[] =
        Array.isArray(participants) && participants.length > 0
            ? participants.map((p: { id?: unknown; name?: unknown }, i: number) => ({
                  id: String(p?.id ?? `participant-${i + 1}`),
                  name: String(p?.name ?? `Participant ${i + 1}`),
              }))
            : [{ id: 'participant-1', name: 'Participant 1' }]

    // ── Re-compute ────────────────────────────────────────────────────────────
    let result: ReturnType<typeof computeResult>
    try {
        result = computeResult(config, combinedSeed, {}, {}, participantOrder)
    } catch (e) {
        res.status(422).json({ error: `Result computation failed: ${(e as Error).message}` })
        return
    }

    // ── Respond ───────────────────────────────────────────────────────────────
    const response: Record<string, unknown> = { valid: true, result }
    if (seedsMatch !== undefined) response.seedsMatch = seedsMatch

    res.status(200).json(response)
}

