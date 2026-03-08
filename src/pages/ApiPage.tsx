import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const BASE_URL = 'https://trusted-random.vercel.app'

// ── Code snippets ─────────────────────────────────────────────────────────────

const CODE_RANDOM_CURL = `curl -X POST ${BASE_URL}/api/random \\
  -H "Content-Type: application/json" \\
  -d '{
    "config": { "type": "dice", "sides": 6, "count": 2, "perUser": false, "revealMode": "simultaneous" },
    "seeds": [
      "a3f9c821e4b076d15f3e8c2a91b0d4e7f6c3a2b1d8e9f0a4b5c6d7e8f9a0b1c2",
      "7c12e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2"
    ],
    "participants": [
      { "id": "alice", "name": "Alice" },
      { "id": "bob",   "name": "Bob" }
    ]
  }'`

const CODE_RANDOM_RESPONSE = `{
  "result": {
    "value": [4, 2]
  },
  "proof": {
    "seeds": ["a3f9...", "7c12..."],
    "combinedSeed": "d4ab2bf5416de3ed1cbea9cf02e4120951f1e1748b7b9c6a1c0677011ab0af90",
    "config": { "type": "dice", "sides": 6, "count": 2, ... },
    "computedAt": 1709912345678
  }
}`

const CODE_VERIFY_CURL = `curl -X POST ${BASE_URL}/api/verify \\
  -H "Content-Type: application/json" \\
  -d '{
    "combinedSeed": "d4ab2bf5416de3ed1cbea9cf02e4120951f1e1748b7b9c6a1c0677011ab0af90",
    "config": { "type": "dice", "sides": 6, "count": 2, "perUser": false, "revealMode": "simultaneous" },
    "seeds": ["a3f9...", "7c12..."]
  }'`

const CODE_VERIFY_RESPONSE = `{
  "valid": true,
  "result": { "value": [4, 2] },
  "seedsMatch": true
}`

const CODE_SEED_JS = `// Generate a cryptographically secure seed — run this in the browser or Node.js
function generateSeed() {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)           // works in browser & Node 18+
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')
}

const mySeed = generateSeed()  // 64-char hex string
console.log(mySeed)            // e.g. "a3f9c821e4b076d1..."`

// ── Endpoint reference ────────────────────────────────────────────────────────

const ENDPOINTS = [
    {
        method: 'POST',
        path: '/api/random',
        desc: 'Combine seeds and compute a verifiable result.',
        fields: [
            { name: 'config', req: true, desc: 'ActionConfig object (see Config types below).' },
            { name: 'seeds', req: true, desc: 'Array of 64-char hex seeds — one per participant.' },
            { name: 'participants', req: false, desc: 'Array of { id, name } objects. Required for perUser dice/number and card-dealer modes.' },
        ],
    },
    {
        method: 'POST',
        path: '/api/verify',
        desc: 'Re-compute a result from a proof to confirm it is genuine.',
        fields: [
            { name: 'combinedSeed', req: true, desc: '64-char hex combined seed from the original proof.' },
            { name: 'config', req: true, desc: 'ActionConfig object — must match the original.' },
            { name: 'seeds', req: false, desc: 'Individual seeds to confirm they XOR to combinedSeed (returns seedsMatch).' },
            { name: 'participants', req: false, desc: 'Participant list — needed to reproduce perUser or card-dealer results.' },
        ],
    },
]

const CONFIG_EXAMPLES = [
    { label: '🪙 Coin flip',      code: '{ "type": "coin" }' },
    { label: '🎲 Dice (shared)',  code: '{ "type": "dice", "sides": 20, "count": 1, "perUser": false, "revealMode": "simultaneous" }' },
    { label: '🎲 Dice (per user)', code: '{ "type": "dice", "sides": 6, "count": 2, "perUser": true, "revealMode": "simultaneous" }' },
    { label: '🔢 Number',         code: '{ "type": "number", "min": 1, "max": 100, "perUser": false }' },
    { label: '🎡 Wheel',          code: '{ "type": "wheel", "options": [{"label":"Red","weight":1},{"label":"Blue","weight":2}] }' },
    { label: '🎯 Picker',         code: '{ "type": "picker", "items": ["Alice","Bob","Carol"], "count": 1, "withReplacement": false }' },
    { label: '📋 List order',     code: '{ "type": "list-order", "items": ["Alpha","Bravo","Charlie"] }' },
    { label: '🃏 Card dealer',    code: '{ "type": "card-dealer", "decks": 1, "cardsPerPlayer": 5, "players": ["Alice","Bob"] }' },
    { label: '👥 Teams',          code: '{ "type": "team-generator", "names": ["A","B","C","D"], "teamCount": 2 }' },
    { label: '📅 Date',           code: '{ "type": "date-picker", "startDate": "2025-01-01", "endDate": "2025-12-31" }' },
]

// ── Component ─────────────────────────────────────────────────────────────────

export default function ApiPage() {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl mx-auto space-y-10 pb-16"
        >
            {/* Hero */}
            <div className="text-center space-y-3 pt-4">
                <div className="text-5xl">🔌</div>
                <h1 className="text-3xl font-extrabold tracking-tight">Developer API</h1>
                <p className="text-gray-500 dark:text-gray-400 text-base max-w-xl mx-auto leading-relaxed">
                    Call our HTTP endpoints to generate verifiable random results — coin flips, dice rolls, card deals, team draws and more.
                    No account required, no API key, CORS-open to everyone.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mt-2">
                    <span className="badge-green text-xs">No API key</span>
                    <span className="badge-green text-xs">CORS open</span>
                    <span className="badge-green text-xs">Cryptographic proof included</span>
                    <span className="badge-green text-xs">Fully verifiable</span>
                </div>
            </div>

            {/* How it works */}
            <section className="space-y-4">
                <h2 className="text-xl font-bold">How it works</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                    {[
                        { icon: '🌱', step: '1', title: 'Each participant generates a seed', desc: 'A 32-byte cryptographically secure hex string — one line of JS, no library needed.' },
                        { icon: '📡', step: '2', title: 'Call POST /api/random', desc: 'Send all seeds + your config. The server XORs the seeds and computes the result deterministically.' },
                        { icon: '✅', step: '3', title: 'Verify the proof', desc: 'Anyone can call POST /api/verify with the returned proof to independently confirm the result.' },
                    ].map((s) => (
                        <div key={s.step} className="card p-5 space-y-2">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">{s.icon}</span>
                                <span className="text-xs font-bold text-brand-500 uppercase tracking-wider">Step {s.step}</span>
                            </div>
                            <h3 className="font-semibold text-sm">{s.title}</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Generate a seed */}
            <section className="space-y-3">
                <h2 className="text-xl font-bold">Step 1 — Generate a seed</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Each participant runs this locally. The seed never leaves their device until they choose to share it.</p>
                <pre className="card p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">{CODE_SEED_JS}</pre>
            </section>

            {/* Endpoint docs */}
            <section className="space-y-6">
                <h2 className="text-xl font-bold">Endpoints</h2>
                {ENDPOINTS.map((ep) => (
                    <div key={ep.path} className="card p-5 space-y-4">
                        <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-bold bg-brand-500 text-white px-2 py-0.5 rounded">{ep.method}</span>
                            <code className="font-mono text-sm font-semibold">{ep.path}</code>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{ep.desc}</p>
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="text-left text-gray-400 border-b border-gray-200 dark:border-gray-700">
                                    <th className="pb-1 pr-4 font-semibold">Field</th>
                                    <th className="pb-1 pr-4 font-semibold">Required</th>
                                    <th className="pb-1 font-semibold">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ep.fields.map((f) => (
                                    <tr key={f.name} className="border-b border-gray-100 dark:border-gray-800">
                                        <td className="py-1.5 pr-4 font-mono text-brand-500">{f.name}</td>
                                        <td className="py-1.5 pr-4">{f.req ? '✅ Yes' : '— No'}</td>
                                        <td className="py-1.5 text-gray-500 dark:text-gray-400">{f.desc}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </section>

            {/* Code examples */}
            <section className="space-y-6">
                <h2 className="text-xl font-bold">Examples</h2>

                <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Roll 2d6 — request</h3>
                    <pre className="card p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">{CODE_RANDOM_CURL}</pre>
                </div>
                <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Roll 2d6 — response</h3>
                    <pre className="card p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">{CODE_RANDOM_RESPONSE}</pre>
                </div>

                <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Verify the proof — request</h3>
                    <pre className="card p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">{CODE_VERIFY_CURL}</pre>
                </div>
                <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Verify the proof — response</h3>
                    <pre className="card p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">{CODE_VERIFY_RESPONSE}</pre>
                </div>
            </section>

            {/* Config types */}
            <section className="space-y-4">
                <h2 className="text-xl font-bold">Config types</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Pass one of these objects as the <code className="font-mono text-brand-500">config</code> field.</p>
                <div className="space-y-2">
                    {CONFIG_EXAMPLES.map((c) => (
                        <div key={c.label} className="card p-3 flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="text-sm font-semibold w-36 shrink-0">{c.label}</span>
                            <pre className="text-xs font-mono text-gray-500 dark:text-gray-400 overflow-x-auto whitespace-pre">{c.code}</pre>
                        </div>
                    ))}
                </div>
            </section>

            {/* Use cases */}
            <section className="space-y-4">
                <h2 className="text-xl font-bold">Use cases</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                    {[
                        { icon: '🃏', label: 'Poker tables', desc: 'Provably fair deck shuffles. No house edge possible.' },
                        { icon: '🐉', label: 'D&D / Tabletop RPGs', desc: 'Verifiable dice rolls for remote tabletop sessions.' },
                        { icon: '🎮', label: 'Game loot', desc: 'Cryptographically fair item drops and random events.' },
                    ].map((u) => (
                        <div key={u.label} className="card p-4 text-center space-y-2">
                            <div className="text-3xl">{u.icon}</div>
                            <div className="font-semibold text-sm">{u.label}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{u.desc}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <div className="card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                    <div className="font-semibold">Need help integrating?</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Reach out via the contact form — happy to help.</div>
                </div>
                <div className="flex gap-3">
                    <Link to="/verify" className="btn-secondary btn-sm">🔍 Verify a proof</Link>
                    <Link to="/" className="btn-primary btn-sm">✨ Create a session</Link>
                </div>
            </div>
        </motion.div>
    )
}

