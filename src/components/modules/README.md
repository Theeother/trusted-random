# src/components/modules — Random Modules

Each random module is split across two sub-folders that mirror each other:

```
configs/    Configuration forms — rendered in the lobby before a round starts
results/    Result display components — rendered after the result is computed
```

All 9 modules use the same commit → reveal → compute flow.  
The only thing that varies is how the host configures the action and how the result is displayed.

---

## The 9 modules

| Module | `ActionConfig.type` | Config form | Result component |
|---|---|---|---|
| 🎴 Coin Flip | `coin` | `CoinConfigForm` | `CoinResult` |
| 🎲 Dice Roll | `dice` | `DiceConfigForm` | `DiceResult` |
| 🔢 Random Number | `number` | `NumberConfigForm` | `GenericResult` |
| 🎡 Spin Wheel | `wheel` | `WheelConfigForm` | `GenericResult` |
| 🎯 Random Picker | `picker` | `PickerConfigForm` | `GenericResult` |
| 📋 List Order | `list-order` | `ListOrderConfigForm` | `GenericResult` |
| 🃏 Card Dealer | `card-dealer` | `CardDealerConfigForm` | `GenericResult` |
| 👥 Team Generator | `team-generator` | `TeamGeneratorConfigForm` | `GenericResult` |
| 📅 Date Picker | `date-picker` | `DatePickerConfigForm` | `GenericResult` |

---

## configs/

Each config form receives one prop:

```ts
interface Props {
  onLaunch: (config: ActionConfig) => void
}
```

When the host confirms their settings the form calls `onLaunch(config)`, which triggers `useSession.launchAction(config)` → writes to Firebase → session status moves to `committing`.

Config forms manage their own local state (controlled inputs) and do no Firebase I/O themselves.

---

## results/

### `CoinResult`
Animated heads/tails reveal with a flip entrance animation.

### `DiceResult`
Handles two modes set by `config.revealMode`:

- **`simultaneous`** — all user rolls shown at once
- **`sequential`** — each roll is hidden behind a "🔒 Hidden" card; the host can reveal one user at a time by clicking "Reveal", which writes `revealedUsers/{userId} = true` to Firebase

### `GenericResult`
Catches everything else. Renders the result based on its shape:

| `result.value` type | Rendered as |
|---|---|
| `string` | Large centred text |
| `number` | Large centred number |
| `string[]` | Numbered list |
| `string[][]` | Grouped team cards |
| `Record<string, string[]>` | Per-player card hands |

For modules with a `perUser` flag (`number`, `dice`), `result.perUserResults` is an array of `UserDiceResult` records, each shown in its own card.

---

## Adding a new module

1. **Define the config type** — add a new branch to the `ActionConfig` union in `src/lib/types.ts`
2. **Add the result logic** — add a `case` to `computeResult()` in `src/lib/resultEngine.ts`
3. **Create a config form** — add `YourModuleConfigForm.tsx` in `configs/`
4. **Wire it up** — register it in `ModulePicker.tsx` (`MODULES` array + `CONFIG_FORMS` map)
5. **Add a result view** (optional) — if `GenericResult` doesn't cover it, create a dedicated component and add a branch to `ResultPanel.renderResult()`

