// ── Participant ───────────────────────────────────────────────────────────────

export interface Participant {
    id: string
    name: string
    isHost: boolean
    role?: 'participant' | 'spectator'
    joinedAt: number
    online: boolean
}

// ── Action modules ────────────────────────────────────────────────────────────

export type ModuleType =
    | 'coin'
    | 'dice'
    | 'number'
    | 'wheel'
    | 'picker'
    | 'list-order'
    | 'card-dealer'
    | 'team-generator'
    | 'date-picker'

export interface CoinConfig {
    type: 'coin'
}

export interface DiceConfig {
    type: 'dice'
    sides: number // faces per die (4,6,8,10,12,20,100,custom)
    count: number // dice per user
    perUser: boolean // true = each participant rolls their own dice
    revealMode: 'simultaneous' | 'sequential'
}

export interface NumberConfig {
    type: 'number'
    min: number
    max: number
    perUser: boolean
}

export interface WheelConfig {
    type: 'wheel'
    options: { label: string; weight: number }[]
}

export interface PickerConfig {
    type: 'picker'
    items: string[]
    count: number
    withReplacement: boolean
}

export interface ListOrderConfig {
    type: 'list-order'
    items: string[]
}

export interface CardDealerConfig {
    type: 'card-dealer'
    decks: number
    cardsPerPlayer: number
    players: string[] // player names / participant ids
}

export interface TeamGeneratorConfig {
    type: 'team-generator'
    names: string[]
    teamCount: number
}

export interface DatePickerConfig {
    type: 'date-picker'
    startDate: string // ISO date string
    endDate: string
}

export type ActionConfig =
    | CoinConfig
    | DiceConfig
    | NumberConfig
    | WheelConfig
    | PickerConfig
    | ListOrderConfig
    | CardDealerConfig
    | TeamGeneratorConfig
    | DatePickerConfig

// ── Commitment round ──────────────────────────────────────────────────────────

export interface Commitment {
    hash: string
    submittedAt: number
}

export interface Reveal {
    seed: string
    submittedAt: number
    verified?: boolean
}

// ── Per-user dice result (for perUser dice mode) ──────────────────────────────

export interface UserDiceResult {
    participantId: string
    participantName: string
    rolls: number[]
    revealed: boolean // host controls per-user reveal in sequential mode
}

// ── Action result ─────────────────────────────────────────────────────────────

export interface ActionResult {
    // For shared single result modules
    value?: unknown
    // For per-user dice
    perUserResults?: UserDiceResult[]
    // Proof data
    proof: {
        commitments: Record<string, string> // userId → hash
        seeds: Record<string, string> // userId → seed
        combinedSeed: string
        verifiedAt: number
    }
    computedAt: number
}

// ── Session status ────────────────────────────────────────────────────────────

export type SessionStatus = 'lobby' | 'action-select' | 'committing' | 'revealing' | 'computing' | 'result'

// ── Full Session ──────────────────────────────────────────────────────────────

export interface Session {
    id: string
    hostId: string
    name?: string
    createdAt: number
    expiresAt: number
    status: SessionStatus
    participants: Record<string, Participant>
    currentAction?: {
        id: string
        config: ActionConfig
        revealedUsers?: Record<string, boolean> // for sequential dice reveal: userId → true
        commitments: Record<string, Commitment>
        reveals: Record<string, Reveal>
        result?: ActionResult
    }
    history: HistoryEntry[]
}

// ── History ───────────────────────────────────────────────────────────────────

export interface HistoryEntry {
    id: string
    config: ActionConfig
    result: ActionResult
    completedAt: number
}
