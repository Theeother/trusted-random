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

Every result panel ships a **Proof Inspector** that shows:

- Each participant's committed hash
- Each participant's revealed seed
- The XOR-combined master seed

To independently verify:
1. Check `SHA-256(revealed_seed) === committed_hash` for each participant
2. XOR all seeds together
3. Feed the combined seed into Mulberry32 with the same action config
4. You'll get the identical result

See [`src/lib/README.md`](src/lib/README.md) for the exact algorithm.

