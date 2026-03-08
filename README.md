# 🎲 TrustedRandom

> Cryptographically verifiable random actions for groups.
> No one — not even the host — can manipulate results after a round starts.

---

## What it is

TrustedRandom is a real-time web app where friends can perform shared random actions (dice rolls, wheel spins, team draws, …) with a mathematical guarantee that nobody cheated.

It uses a **hash commitment scheme**: every participant locks in a secret seed _before_ any seeds are revealed, so the final result is determined by everyone's combined entropy — not by any single person.

---

## Trust model (the short version)

```
1. Each participant generates 32 cryptographically random bytes  →  their private seed
2. They publish  SHA-256(seed)  as a commitment  (hash is visible, seed is not)
3. Once ALL commitments are in, everyone reveals their seed
4. Anyone can verify:  SHA-256(revealed_seed) === committed_hash
5. Combined seed  =  seed_1 XOR seed_2 XOR … XOR seed_N
6. Result  =  deterministicPRNG(combined_seed, action_config)
```

Because XOR is commutative, the result depends equally on every participant.
Changing your seed after committing changes your hash → **caught immediately**.
Controlling the result requires controlling every participant simultaneously → **computationally infeasible**.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS |
| Animation | Framer Motion |
| State | Zustand (local) + Firebase Realtime DB (shared) |
| Crypto | Web Crypto API (`crypto.subtle`, `crypto.getRandomValues`) |
| Routing | React Router v6 |
| Sharing | qrcode.react |

---

## Project layout

```
src/
  lib/           Core engine — crypto, types, result computation, Firebase service
  hooks/         useSession — the session state-machine hook
  components/
    layout/      App shell (header, footer, dark-mode toggle)
    session/     Commit / Reveal / Result / Participant UI
    modules/
      configs/   Per-module configuration forms (9 modules)
      results/   Per-module result display components
  pages/         HomePage, SessionPage
  store/         Zustand stores (appStore, sessionStore)
```

---

## The 9 random modules

| Module | Description |
|---|---|
| 🎴 Coin Flip | Heads or Tails |
| 🎲 Dice Roll | Custom dice count + sides; optional per-user rolls with sequential reveal |
| 🔢 Random Number | Integer in a user-defined range; optional per-user mode |
| 🎡 Spin Wheel | Weighted custom labels |
| 🎯 Random Picker | Pick N items from a list, with or without replacement |
| 📋 List Order | Fisher-Yates shuffle of a custom list |
| 🃏 Card Dealer | Deal hands from one or more standard decks |
| 👥 Team Generator | Split a list of names into balanced random teams |
| 📅 Date Picker | Pick a random day within a date range |

All modules use the same commit → reveal → compute flow.

---

## Verifying a result yourself

Every result panel ships a **Proof Inspector** that shows you the raw data needed for independent verification:

- Each participant's **committed hash** — published _before_ seeds were revealed
- Each participant's **revealed seed** — published _after_ all commitments were in
- The **XOR-combined master seed**
- The **action configuration** (number of dice, list of items, etc.)

Verification has three stages: **verify seeds → reproduce the combined seed → rerun the algorithm**.
Everything runs in a plain browser console — no installation required.

---

### Stage 1 — Verify every commitment

For each participant, confirm their revealed seed matches the hash they committed to _before_ the reveal:

```js
async function verifySeed(revealedSeedHex, committedHashHex) {
  const bytes = new Uint8Array(revealedSeedHex.match(/../g).map(h => parseInt(h, 16)));
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes.buffer);
  const computed = Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, '0')).join('');
  return computed === committedHashHex;
}

// Example:
await verifySeed('<paste revealed seed>', '<paste committed hash>');
// → true  means the participant could not have changed their seed after committing
```

**Why this works:** SHA-256 is a one-way function. Finding a different seed that produces the same hash is computationally infeasible (~2¹²⁸ operations). If this returns `true`, the seed was locked in before the reveal phase began.

---

### Stage 2 — Reproduce the combined seed

XOR all revealed seeds byte-by-byte. Order does not matter.

```js
function combineSeeds(hexSeeds) {
  const bufs = hexSeeds.map(h => new Uint8Array(h.match(/../g).map(b => parseInt(b, 16))));
  const combined = new Uint8Array(bufs[0].length);
  for (const b of bufs) b.forEach((byte, i) => { combined[i] ^= byte; });
  return Array.from(combined).map(b => b.toString(16).padStart(2, '0')).join('');
}

const masterSeed = combineSeeds(['<seed1_hex>', '<seed2_hex>' /*, ... */]);
```

**Why this works:** XOR is commutative and associative — order is irrelevant. No single participant can predict or steer the XOR of everyone's seeds, because they would need to know all other seeds before they lock in their own commitment.

---

### Stage 3 — Rebuild the PRNG

The 32-byte master seed is folded into a single 32-bit integer, then fed to **Mulberry32**, a fast deterministic PRNG:

```js
function buildPRNG(masterSeedHex) {
  const bytes = new Uint8Array(masterSeedHex.match(/../g).map(h => parseInt(h, 16)));
  let seed32 = 0;
  // Fold 32 bytes (8 × 32-bit words) into one 32-bit integer via XOR
  for (let i = 0; i < bytes.length; i += 4) {
    const word = ((bytes[i] << 24) | (bytes[i+1] << 16) | (bytes[i+2] << 8) | bytes[i+3]) >>> 0;
    seed32 ^= word;
  }
  if (seed32 === 0) seed32 = 0xdeadbeef; // avoid the degenerate all-zero state

  // Mulberry32
  return function rng() {
    seed32 = (seed32 + 0x6d2b79f5) | 0;
    let t = Math.imul(seed32 ^ (seed32 >>> 15), 1 | seed32);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // → [0, 1)
  };
}

const rng = buildPRNG(masterSeed);
```

The sequence is deterministic — every client with the same `masterSeed` gets the same stream of numbers.

---

## 🔍 Verify results yourself

Every result comes with a **Proof Inspector** — a built-in panel that shows you the raw commitments, revealed seeds, and combined master seed used to produce the outcome.

You can also step through the full verification flow interactively on the dedicated verifier page:

👉 **[Verify a result → trustedrandom.app/verify](https://trustedrandom.app/verify)**

No installation required — it runs entirely in your browser.

---

## 📬 Contact

Have a question, feedback, or a use case to share?

✉️ [ka.seddik@gmail.com](mailto:ka.seddik@gmail.com)
