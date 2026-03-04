# src/lib — Core Engine

The cryptographic trust engine and shared data layer.  
Nothing in here is React-specific; it can be tested or reused independently.

---

## Files

### `crypto.ts` — Cryptographic primitives

| Export | Purpose |
|---|---|
| `generateSeed()` | Returns 32 random bytes as a hex string via `crypto.getRandomValues` |
| `hashSeed(hex)` | Returns `SHA-256(seed)` as a hex string via `crypto.subtle.digest` |
| `combineSeeds(hexArr)` | XOR-folds an array of hex seeds into one combined hex seed |
| `verifySeed(seed, hash)` | Returns `true` if `SHA-256(seed) === hash` |
| `mulberry32(seed32)` | Fast deterministic PRNG — given the same 32-bit seed always produces the same sequence |
| `buildPRNG(combinedHex)` | Folds 32 hex bytes into a 32-bit integer and returns a `mulberry32` instance |
| `deterministicShuffle(arr, rng)` | Fisher-Yates shuffle driven by the PRNG — does not mutate the input |
| `deterministicInt(min, max, rng)` | Draws an integer in `[min, max]` inclusive from the PRNG |

**Why Mulberry32?**  
It is tiny, fast, and well-tested. Given the same seed it is 100% deterministic across all JS runtimes, so every participant independently derives the exact same result without any network round-trip.

**Why XOR to combine seeds?**  
XOR is commutative and associative — participant order doesn't matter. Every participant contributes exactly one bit of influence per bit of output. No participant can predict or steer the combined seed without knowing everyone else's seed first, and seeds are only revealed after all commitments are locked.

---

### `types.ts` — Shared TypeScript types

Key types:

```ts
Session          // The full Firebase document for one session
Participant      // A user in a session (id, name, isHost, online, joinedAt)
ActionConfig     // Union type across all 9 modules (discriminated by `type`)
ActionResult     // The computed outcome: value | perUserResults | proof | computedAt
Commitment       // { hash, submittedAt } — what a participant submits in the commit phase
Reveal           // { seed, submittedAt } — what a participant submits in the reveal phase
ModuleType       // 'coin' | 'dice' | 'number' | 'wheel' | 'picker' | 'list-order' | 'card-dealer' | 'team-generator' | 'date-picker'
```

The session `status` field is the state machine gate:

```
lobby → committing → revealing → computing → result → (back to lobby)
```

---

### `resultEngine.ts` — Deterministic result computation

```ts
computeResult(config, combinedSeed, _commitments, _seeds, participantOrder)
  → Omit<ActionResult, 'proof' | 'computedAt'>
```

Builds a `mulberry32` PRNG from `combinedSeed`, then delegates to the matching branch for each `config.type`.  
The caller (`useSession.ts`) adds `proof` and `computedAt` before writing to Firebase.

Each module is a pure function of `(rng, config)` — no side effects, fully reproducible.

---

### `sessionService.ts` — Firebase read/write helpers

Thin wrappers around the Firebase Realtime DB.  
All writes are path-scoped so concurrent participants can't clobber each other.

| Function | Firebase path written |
|---|---|
| `createSession` | `sessions/{id}` |
| `joinSession` | `sessions/{id}/participants/{userId}` |
| `leaveSession` | `sessions/{id}/participants/{userId}/online` → `false` |
| `setSessionStatus` | `sessions/{id}/status` |
| `startAction` | `sessions/{id}/currentAction` + `sessions/{id}/status` → `committing` |
| `submitCommitment` | `sessions/{id}/currentAction/commitments/{userId}` |
| `submitReveal` | `sessions/{id}/currentAction/reveals/{userId}` |
| `revealUserResult` | `sessions/{id}/currentAction/revealedUsers/{userId}` → `true` |
| `setActionResult` | `sessions/{id}/currentAction/result` + status → `result` + archives to history |
| `resetToLobby` | Clears `currentAction`, sets status → `lobby` |
| `subscribeToSession` | `onValue` listener — returns an unsubscribe function |

---

### `firebase.ts` — Firebase app initialisation

Reads `VITE_FIREBASE_*` environment variables and exports the `db` (Realtime Database) instance.  
Falls back to demo placeholder values so the app compiles without a `.env.local` file.

