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

## Quick start

### 1. Clone & install

```bash
git clone <your-fork>
cd trustedRandom
npm install
```

### 2. Set up Firebase

Create a project at <https://console.firebase.google.com/>, enable **Realtime Database**, then copy your config:

```bash
cp .env.example .env.local
# Fill in your VITE_FIREBASE_* values
```

Realtime Database rules for development (lock these down before going public):

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

### 3. Run

```bash
npm run dev        # development server
npm run build      # production bundle
npm run preview    # preview the production build locally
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

Call `rng()` exactly as each module does below. The sequence is deterministic — every client with the same `masterSeed` gets the same stream of numbers.

---

### Per-module verification

All helper functions (`deterministicInt`, `deterministicShuffle`) from the snippets above carry over to every module below. Build `rng` once from the master seed, then step through the calls in order.

#### 🎴 Coin Flip

```js
const result = rng() < 0.5 ? 'Heads' : 'Tails';
```

One `rng()` call. Values in `[0, 0.5)` → **Heads**; `[0.5, 1)` → **Tails**.

---

#### 🎲 Dice Roll

**Shared mode** — one set of dice for the whole group:

```js
const rolls = Array.from({ length: count }, () => 1 + Math.floor(rng() * sides));
// count × rng() calls, one per die
```

**Per-user mode** — each participant gets their own set of rolls:

```js
// participantsInOrder = the list exactly as shown in the Proof Inspector
const perUser = participantsInOrder.map(name => ({
  name,
  rolls: Array.from({ length: count }, () => 1 + Math.floor(rng() * sides)),
}));
// advances rng() by (count) calls per participant, in the listed order
```

**Why order matters for per-user mode:** the PRNG is a single sequential stream; the first participant consumes the first `count` numbers, the second gets the next `count`, and so on. The Proof Inspector shows the authoritative participant order.

---

#### 🔢 Random Number

**Shared mode:**

```js
const result = min + Math.floor(rng() * (max - min + 1));
// One rng() call. Range is inclusive on both ends.
```

**Per-user mode:**

```js
const perUser = participantsInOrder.map(name => ({
  name,
  value: min + Math.floor(rng() * (max - min + 1)),
}));
```

---

#### 🎡 Spin Wheel

Options carry weights. One `rng()` call picks a point in `[0, totalWeight)`, then walks the option list:

```js
const totalWeight = options.reduce((s, o) => s + o.weight, 0);
let pick = rng() * totalWeight;
let result = options[options.length - 1].label; // fallback (floating-point safety)
for (const opt of options) {
  pick -= opt.weight;
  if (pick <= 0) { result = opt.label; break; }
}
```

**Why this gives fair weighted picks:** the probability of landing on an option equals its weight divided by the total weight — exactly its configured share.

---

#### 🎯 Random Picker

Picks N items from the list, optionally without replacement:

```js
const pool = [...items]; // same order as configured
const picked = [];
for (let i = 0; i < count; i++) {
  if (pool.length === 0) break;
  const idx = Math.floor(rng() * pool.length); // one rng() call per pick
  picked.push(pool[idx]);
  if (!withReplacement) pool.splice(idx, 1);   // shrink pool if no replacement
}
```

With replacement, the same item can appear multiple times. Without replacement, the pool shrinks, so each subsequent pick is over fewer items.

---

#### 📋 List Order

Fisher-Yates shuffle of the full list:

```js
const arr = [...items];
for (let i = arr.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1)); // one rng() call per position
  [arr[i], arr[j]] = [arr[j], arr[i]];
}
// arr is the shuffled result
```

`n − 1` total `rng()` calls where `n` is the list length. Fisher-Yates produces every permutation with exactly equal probability.

---

#### 🃏 Card Dealer

Build the deck(s) in a fixed canonical order, shuffle, then deal hands sequentially:

```js
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

const deck = [];
for (let d = 0; d < decks; d++)
  for (const suit of SUITS)
    for (const rank of RANKS)
      deck.push(rank + suit); // 52 cards per deck, suits then ranks

// Fisher-Yates shuffle (same algorithm as List Order)
const shuffled = [...deck];
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}

// Deal: player 0 gets cards [0..cardsPerPlayer-1], player 1 gets the next slice, etc.
const hands = {};
players.forEach((player, i) => {
  hands[player] = shuffled.slice(i * cardsPerPlayer, (i + 1) * cardsPerPlayer);
});
```

Players are dealt in the order listed in the Proof Inspector.

---

#### 👥 Team Generator

Shuffle all names, then distribute round-robin across teams:

```js
// Fisher-Yates shuffle of names
const shuffled = [...names];
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}

const teams = Array.from({ length: teamCount }, () => []);
shuffled.forEach((name, i) => teams[i % teamCount].push(name));
// Person 0 → Team 0, person 1 → Team 1, …, person teamCount → Team 0 again
```

Round-robin assignment ensures teams are as equal in size as possible.

---

#### 📅 Date Picker

Picks a uniformly random day within the inclusive range:

```js
const msPerDay = 86400000;
const start = new Date(startDate).getTime(); // midnight local time of the start date
const end   = new Date(endDate).getTime();
const totalDays = Math.floor((end - start) / msPerDay);

// deterministicInt(0, totalDays) — one rng() call
const dayOffset = Math.floor(rng() * (totalDays + 1));
const pickedDate = new Date(start + dayOffset * msPerDay);

// Display format used by the app:
pickedDate.toLocaleDateString('en-US', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});
```

Each of the `totalDays + 1` days has an equal probability of `1 / (totalDays + 1)`.

---

### Full self-contained verification snippet

Paste this into any browser console, fill in your proof data, and it recomputes the result from scratch:

```js
// ── 1. Paste your proof data ───────────────────────────────────────────────
const seeds       = ['<alice_seed_hex>', '<bob_seed_hex>']; // revealed seeds (any order)
const commitments = ['<alice_hash_hex>', '<bob_hash_hex>']; // corresponding commitments

async function verifyAll() {
  // ── 2. Verify every commitment ───────────────────────────────────────────
  for (let i = 0; i < seeds.length; i++) {
    const bytes = new Uint8Array(seeds[i].match(/../g).map(h => parseInt(h, 16)));
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes.buffer);
    const computed = Array.from(new Uint8Array(hashBuf))
      .map(b => b.toString(16).padStart(2, '0')).join('');
    console.log(`Seed ${i}: ${computed === commitments[i] ? '✅ valid' : '❌ MISMATCH'}`);
  }

  // ── 3. Combine seeds ─────────────────────────────────────────────────────
  const bufs = seeds.map(h => new Uint8Array(h.match(/../g).map(b => parseInt(b, 16))));
  const combined = new Uint8Array(bufs[0].length);
  for (const b of bufs) b.forEach((byte, i) => { combined[i] ^= byte; });
  const masterSeed = Array.from(combined).map(b => b.toString(16).padStart(2, '0')).join('');
  console.log('Master seed:', masterSeed);

  // ── 4. Build PRNG ────────────────────────────────────────────────────────
  let seed32 = 0;
  for (let i = 0; i < combined.length; i += 4) {
    const w = ((combined[i]<<24)|(combined[i+1]<<16)|(combined[i+2]<<8)|combined[i+3])>>>0;
    seed32 ^= w;
  }
  if (seed32 === 0) seed32 = 0xdeadbeef;
  function rng() {
    seed32 = (seed32 + 0x6d2b79f5) | 0;
    let t = Math.imul(seed32 ^ (seed32 >>> 15), 1 | seed32);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ── 5. Compute result — swap in the snippet for your module ──────────────
  console.log('Coin flip:', rng() < 0.5 ? 'Heads' : 'Tails');
  // Replace the line above with the per-module snippet of your choice.
}

verifyAll();
```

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

