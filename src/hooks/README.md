# src/hooks — Session Hook

## `useSession(sessionId?)`

The single hook that drives the entire commit-reveal-result flow.  
It owns all side effects: Firebase subscription, auto-advance logic, and the public action API consumed by the UI.

---

### Usage

```ts
// On HomePage — no sessionId needed (create / join only)
const { create, join } = useSession()

// On SessionPage — pass the sessionId to subscribe
const { session, isHost, commit, reveal, launchAction, reset } = useSession(sessionId)
```

---

### Returned values

| Value | Type | Description |
|---|---|---|
| `session` | `Session \| null` | Live session data synced from Firebase |
| `isHost` | `boolean` | Whether the current user is the session host |
| `myParticipant` | `Participant \| undefined` | The current user's participant record |
| `mySeed` | `string \| null` | The locally-held seed (never sent to Firebase until reveal) |
| `myHash` | `string \| null` | The hash of `mySeed` (submitted as the commitment) |
| `create(name)` | `async` | Creates a new session and navigates to it |
| `join(id, name)` | `async` | Joins an existing session and navigates to it |
| `launchAction(config)` | `async` | Host-only: starts a new action round with the given config |
| `commit()` | `async` | Generates a seed, stores it locally, submits the hash to Firebase |
| `reveal()` | `async` | Submits the locally-stored seed to Firebase |
| `reset()` | `async` | Host-only: clears the current action and returns to lobby |

---

### State machine — auto-advance logic

The hook watches `session.status` and fires two automatic transitions:

**`committing` → `revealing`**  
Triggered when every online participant has an entry in `currentAction.commitments`.  
Only the host writes the status change (prevents duplicate writes).

**`revealing` → result computation**  
Triggered when every online participant has an entry in `currentAction.reveals`.  
The host calls `computeAndSaveResult()` which:
1. Verifies each `SHA-256(revealed_seed) === committed_hash` — warns on mismatch
2. XOR-combines all seeds into `combinedSeed`
3. Calls `computeResult(config, combinedSeed, …)` from `resultEngine.ts`
4. Attaches `proof` (commitments + seeds + combinedSeed) and `computedAt` timestamp
5. Writes the full `ActionResult` to Firebase + archives the round to session history

---

### Seed lifecycle

```
commit()
  └── generateSeed()           → stored in Zustand (mySeed)
  └── hashSeed(seed)           → stored in Zustand (myHash)
  └── submitCommitment(hash)   → written to Firebase

reveal()
  └── submitReveal(mySeed)     → written to Firebase

computeAndSaveResult()
  └── clearMySeed()            → wipes seed from Zustand
```

The raw seed never leaves the browser until `reveal()` is explicitly called.  
After the result is computed, `clearMySeed()` ensures it isn't kept in memory.

