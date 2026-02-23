/**
 * Ultimate Texas Hold'em — complete game engine (pure functions, no side effects).
 *
 * Phase flow:
 *   IDLE → BETTING → PREFLOP → FLOP → TURN_RIVER → SHOWDOWN → BETTING → …
 *
 * If player bets preflop (3x / 4x) the flop+turn+river are all dealt and the
 * game skips straight to SHOWDOWN.
 * If player bets on the flop (2x) turn+river are dealt and it goes to SHOWDOWN.
 * If player has not bet by the turn/river they MUST bet 1x or fold.
 */

import { Deck } from './deck.js'
import { evaluate7CardHand, compareHands, RANK_NAMES } from './handEvaluator.js'

export const PHASES = {
  IDLE:        'IDLE',
  BETTING:     'BETTING',
  PREFLOP:     'PREFLOP',
  FLOP:        'FLOP',
  TURN_RIVER:  'TURN_RIVER',
  SHOWDOWN:    'SHOWDOWN'
}

// ─── Deck singleton reused across hands ────────────────────────────────────
const deck = new Deck()

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Start a new hand. Returns initial game state.
 * @param {number} ante  - Ante bet amount (Blind = ante automatically)
 * @param {number} trips - Optional Trips side bet (0 to skip)
 */
export function dealNewHand(ante, trips = 0) {
  deck.reset()
  deck.shuffle()

  const playerCards    = deck.deal(2)
  const dealerCards    = deck.deal(2)
  const flopCards      = deck.deal(3)
  const turnRiverCards = deck.deal(2)

  return {
    phase:            PHASES.PREFLOP,
    playerCards,
    dealerCards,
    communityCards:   [],     // revealed gradually
    flopCards,
    turnRiverCards,
    ante,
    blind:            ante,   // always equal to ante in UTH
    trips,
    playBet:          0,
    playBetMultiplier: 0,
    folded:           false,
    result:           null
  }
}

/**
 * Pre-flop player action.
 * @param {object} state
 * @param {'4x'|'3x'|'check'} action
 */
export function preflopAction(state, action) {
  const s = { ...state }

  if (action === '4x' || action === '3x') {
    const mult           = action === '4x' ? 4 : 3
    s.playBet            = s.ante * mult
    s.playBetMultiplier  = mult
    // Reveal all community cards immediately and proceed to showdown
    s.communityCards     = [...s.flopCards, ...s.turnRiverCards]
    s.phase              = PHASES.SHOWDOWN
    s.result             = calculateResult(s)
  } else {
    // check → reveal flop
    s.communityCards = [...s.flopCards]
    s.phase          = PHASES.FLOP
  }

  return s
}

/**
 * Flop player action.
 * @param {object} state
 * @param {'2x'|'check'} action
 */
export function flopAction(state, action) {
  const s = { ...state }

  if (action === '2x') {
    s.playBet           = s.ante * 2
    s.playBetMultiplier = 2
    s.communityCards    = [...s.flopCards, ...s.turnRiverCards]
    s.phase             = PHASES.SHOWDOWN
    s.result            = calculateResult(s)
  } else {
    // check → reveal turn + river
    s.communityCards = [...s.flopCards, ...s.turnRiverCards]
    s.phase          = PHASES.TURN_RIVER
  }

  return s
}

/**
 * Turn/River player action.
 * @param {object} state
 * @param {'1x'|'fold'} action
 */
export function turnRiverAction(state, action) {
  const s = { ...state }

  if (action === 'fold') {
    s.folded = true
  } else {
    s.playBet           = s.ante * 1
    s.playBetMultiplier = 1
  }

  s.phase  = PHASES.SHOWDOWN
  s.result = calculateResult(s)
  return s
}

// ─── Result Calculation ──────────────────────────────────────────────────────

export function calculateResult(state) {
  if (state.folded) {
    const tripsResult = resolveTrips(state)
    const net = -(state.ante + state.blind) + tripsResult.winnings
    return {
      folded:          true,
      playerWon:       false,
      tie:             false,
      dealerQualified: false,
      playerHand:      null,
      dealerHand:      null,
      tripsResult,
      net,
      breakdown: [
        { label: 'Ante',  amount: -state.ante  },
        { label: 'Blind', amount: -state.blind },
        ...(state.trips > 0 ? [{ label: 'Trips', amount: tripsResult.winnings }] : [])
      ]
    }
  }

  const playerHand      = evaluate7CardHand([...state.playerCards, ...state.communityCards])
  const dealerHand      = evaluate7CardHand([...state.dealerCards, ...state.communityCards])
  const dealerQualified = dealerHand.rank >= 1   // pair or better
  const cmp             = compareHands(playerHand, dealerHand)
  const playerWon       = cmp > 0
  const tie             = cmp === 0
  const tripsResult     = resolveTrips(state)

  let anteAmount  = 0
  let blindAmount = 0
  let playAmount  = 0

  if (playerWon) {
    playAmount  = state.playBet                                       // always 1:1
    anteAmount  = dealerQualified ? state.ante : 0                    // push if unqualified
    blindAmount = blindBonus(playerHand.rank, state.blind)            // 0 = push for weak hands
  } else if (tie) {
    // all bets push → net change = 0
    anteAmount  = 0
    blindAmount = 0
    playAmount  = 0
  } else {
    // player loses
    anteAmount  = -state.ante
    blindAmount = -state.blind
    playAmount  = -state.playBet
  }

  const net = anteAmount + blindAmount + playAmount + tripsResult.winnings

  return {
    folded: false,
    playerWon,
    tie,
    dealerQualified,
    playerHand,
    dealerHand,
    tripsResult,
    net,
    breakdown: [
      { label: 'Ante',  amount: anteAmount  },
      { label: 'Blind', amount: blindAmount },
      { label: 'Play',  amount: playAmount  },
      ...(state.trips > 0 ? [{ label: 'Trips', amount: tripsResult.winnings }] : [])
    ]
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Blind bonus payout (profit only – 0 means push, player keeps bet).
 * Royal Flush 500:1 | Straight Flush 50:1 | Quads 10:1 | Full House 3:1
 * Flush 3:2 | Straight 1:1 | else push
 */
function blindBonus(handRank, blindBet) {
  const multipliers = { 9: 500, 8: 50, 7: 10, 6: 3, 5: 1.5, 4: 1 }
  const mult = multipliers[handRank]
  return mult !== undefined ? blindBet * mult : 0
}

/**
 * Resolve the Trips side bet.
 * Three of a Kind 3:1, Straight 6:1, Flush 7:1, Full House 8:1,
 * Quads 30:1, Straight Flush 40:1, Royal Flush 50:1
 * Pays regardless of who wins the main hand.
 */
function resolveTrips(state) {
  const { trips, playerCards, communityCards } = state
  if (trips === 0) return { winnings: 0, won: false }

  const available = [...playerCards, ...communityCards]
  if (available.length < 5) return { winnings: 0, won: false, pending: true }

  const hand = evaluate7CardHand(available)
  const mult = { 9: 50, 8: 40, 7: 30, 6: 8, 5: 7, 4: 6, 3: 3 }[hand.rank]

  if (mult !== undefined) {
    return { winnings: trips * mult, won: true, handRank: hand.rank, handDescription: hand.description }
  }
  return { winnings: -trips, won: false, handRank: hand.rank, handDescription: hand.description }
}

/**
 * Total chips wagered in a hand (for bankroll bookkeeping before result).
 */
export function totalWagered(state) {
  return state.ante + state.blind + state.trips + state.playBet
}

/**
 * Human-readable summary of a finished hand result.
 */
export function resultSummary(result) {
  if (!result) return ''
  if (result.folded) return 'Folded — lost Ante & Blind'
  if (result.tie) return 'Push — all bets returned'
  if (result.playerWon) {
    const q = result.dealerQualified ? '' : ' (dealer did not qualify)'
    return `You win${q}! ${result.playerHand.description}`
  }
  return `Dealer wins. ${result.dealerHand.description} beats ${result.playerHand.description}`
}

export { RANK_NAMES }
