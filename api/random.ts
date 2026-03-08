/**
 * POST /api/random
 *
 * Accepts an ActionConfig, an array of hex seeds (one per participant),
 * and an optional participants list.  XORs the seeds, runs computeResult,
 * and returns the result together with a cryptographic proof.
 *
 * Body:
 * {
 *   "config": { "type": "dice", "sides": 6, "count": 2, "perUser": false, "revealMode": "simultaneous" },
 *   "seeds":  ["a3f9...", "7c12..."],            // hex strings, 64 chars each
 *   "participants": [{ "id": "p1", "name": "Alice" }]  // optional; required for perUser modes
 * }
 *
 * Response 200:
 * {
 *   "result":  { "value": [4, 2] },
 *   "proof":   { "seeds": [...], "combinedSeed": "...", "config": {...}, "computedAt": 123 }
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

// Minimal validation helpers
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
    // CORS pre-flight
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v))
    if (req.method === 'OPTIONS') { res.status(204).end(); return }
    if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed. Use POST.' }); return }

    // Vercel auto-parses JSON bodies; guard in case content-type is wrong
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body

    const { config, seeds, participants } = body ?? {}

    // ── Validate ──────────────────────────────────────────────────────────────
    if (!validateConfig(config)) {
        res.status(400).json({ error: 'Invalid or missing "config". Must include a valid "type" field.' })
        return
    }

    if (!Array.isArray(seeds) || seeds.length === 0) {
        res.status(400).json({ error: '"seeds" must be a non-empty array of 64-char hex strings.' })
        return
    }
    for (const s of seeds) {
        if (!isHex64(s)) {
            res.status(400).json({ error: `Invalid seed "${String(s).slice(0, 20)}…". Each seed must be a 64-character lowercase hex string.` })
            return
        }
    }

    // Build participant list (used for perUser dice/number and card-dealer)
    const participantOrder: { id: string; name: string }[] =
        Array.isArray(participants) && participants.length > 0
            ? participants.map((p: { id?: unknown; name?: unknown }, i: number) => ({
                  id: String(p?.id ?? `participant-${i + 1}`),
                  name: String(p?.name ?? `Participant ${i + 1}`),
              }))
            : seeds.map((_: unknown, i: number) => ({ id: `participant-${i + 1}`, name: `Participant ${i + 1}` }))

    // ── Compute ───────────────────────────────────────────────────────────────
    let combinedSeed: string
    try {
        combinedSeed = combineSeeds(seeds)
    } catch (e) {
        res.status(400).json({ error: `Seed combination failed: ${(e as Error).message}` })
        return
    }

    let result: ReturnType<typeof computeResult>
    try {
        result = computeResult(config, combinedSeed, {}, {}, participantOrder)
    } catch (e) {
        res.status(422).json({ error: `Result computation failed: ${(e as Error).message}` })
        return
    }

    // ── Respond ───────────────────────────────────────────────────────────────
    res.status(200).json({
        result,
        proof: {
            seeds,
            combinedSeed,
            config,
            computedAt: Date.now(),
        },
    })
}

