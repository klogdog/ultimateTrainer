/**
 * GTO Strategy Advisor for Ultimate Texas Hold'em.
 *
 * Pre-flop  → { action: '4x'|'check', reason }
 * Flop      → { action: '2x'|'check', reason }
 * Turn/River → { action: '1x'|'fold',  reason }
 */

import {
  evaluate7CardHand,
  holePairsMade,
  countStraightOuts,
  getFlushDrawSuit,
  RANK_NAMES
} from './handEvaluator.js'

const rn = v => RANK_NAMES[v] || String(v)

// ─── PRE-FLOP ────────────────────────────────────────────────────────────────

/**
 * GTO pre-flop advice.
 * Bet 4x with any of:
 *   • Any pair
 *   • Any Ace
 *   • K2s+ / K5o+
 *   • Q6s+ / Q8o+
 *   • J8s+ / JTo+
 *   • Suited broadway (T/J/Q/K — Royal Flush draw with 3+ to royals once community dealt)
 */
export function getPreFlopAdvice(holeCards) {
  const [c1, c2] = holeCards
  const hi       = Math.max(c1.value, c2.value)
  const lo       = Math.min(c1.value, c2.value)
  const suited   = c1.suit === c2.suit

  // ── Pair ───────────────────────────────────────────────────────────────────
  if (c1.value === c2.value) {
    return {
      action: '4x',
      reason: `Pocket pair of ${rn(c1.value)}s — strong hand, always bet 4x preflop`
    }
  }

  // ── Any Ace ────────────────────────────────────────────────────────────────
  if (hi === 14) {
    return {
      action: '4x',
      reason: `Ace-${rn(lo)}${suited ? ' suited' : ''} — any Ace is a 4x preflop bet`
    }
  }

  // ── King ───────────────────────────────────────────────────────────────────
  if (hi === 13) {
    if (suited) {
      return { action: '4x', reason: `K${rn(lo)} suited (K2s+) — bet 4x` }
    }
    if (lo >= 5) {
      return { action: '4x', reason: `K${rn(lo)} offsuit (K5o+) — bet 4x` }
    }
  }

  // ── Queen ──────────────────────────────────────────────────────────────────
  if (hi === 12) {
    if (suited && lo >= 6) {
      return { action: '4x', reason: `Q${rn(lo)} suited (Q6s+) — bet 4x` }
    }
    if (!suited && lo >= 8) {
      return { action: '4x', reason: `Q${rn(lo)} offsuit (Q8o+) — bet 4x` }
    }
  }

  // ── Jack ───────────────────────────────────────────────────────────────────
  if (hi === 11) {
    if (suited && lo >= 8) {
      return { action: '4x', reason: `J${rn(lo)} suited (J8s+) — bet 4x` }
    }
    if (!suited && lo >= 10) {
      return { action: '4x', reason: `J${rn(lo)} offsuit (JTo+) — bet 4x` }
    }
  }

  // ── Suited Broadway (Royal Flush draw: T-J, T-Q, T-K already covered by K/Q/J rules above) ──
  if (suited && hi >= 10 && lo >= 10) {
    return {
      action: '4x',
      reason: `${rn(hi)}-${rn(lo)} suited broadway — Royal Flush draw, bet 4x`
    }
  }

  return {
    action: 'check',
    reason: `${rn(hi)}-${rn(lo)} ${suited ? 'suited' : 'offsuit'} — below 4x threshold, check`
  }
}

// ─── FLOP ────────────────────────────────────────────────────────────────────

/**
 * GTO flop advice (player checked preflop; 5 cards visible: 2 hole + 3 community).
 * Bet 2x with any of:
 *   • Made pair or better using ≥1 hole card
 *   • 4+ cards to a flush involving a hole card
 *   • 8+ outs to a straight (open-ended draw)
 *   • Two overcards to the board + flush or straight draw
 *   • Two pair or better (any form)
 */
export function getFlopAdvice(holeCards, communityCards) {
  const allCards = [...holeCards, ...communityCards]
  const hand     = evaluate7CardHand(allCards)

  // ── Two pair or better (always bet) ─────────────────────────────────────
  if (hand.rank >= 2) {
    const hUsed = holePairsMade(holeCards, communityCards)
    if (hUsed || hand.rank >= 4) {
      return { action: '2x', reason: `${hand.description} — strong made hand, bet 2x` }
    }
  }

  // ── Made pair using hole card ─────────────────────────────────────────────
  if (hand.rank === 1) {
    if (holePairsMade(holeCards, communityCards)) {
      return { action: '2x', reason: `${hand.description} using your hole card — bet 2x` }
    }
  }

  // ── Flush draw (4 to a flush with hole card) ──────────────────────────────
  const flushSuit = getFlushDrawSuit(holeCards, allCards)
  if (flushSuit) {
    const suitName = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }[flushSuit]
    return { action: '2x', reason: `4 cards to a ${suitName} flush — bet 2x` }
  }

  // ── Open-ended straight draw (8+ outs) ────────────────────────────────────
  const sOuts = countStraightOuts(allCards)
  if (sOuts >= 8) {
    return { action: '2x', reason: `${sOuts} outs to a straight (open-ended draw) — bet 2x` }
  }

  // ── Two overcards + any draw (4 outs is still a gutshot draw) ────────────
  if (isTwoOvercards(holeCards, communityCards)) {
    if (flushSuit || sOuts >= 4) {
      return {
        action: '2x',
        reason: `Two overcards (${rn(holeCards[0].value)}-${rn(holeCards[1].value)}) with draw — bet 2x`
      }
    }
  }

  return {
    action: 'check',
    reason: `Weak flop — no pair, no strong draw; check and see turn/river for free`
  }
}

// ─── TURN / RIVER ─────────────────────────────────────────────────────────────

/**
 * GTO turn/river advice (all 5 community cards visible; must bet 1x or fold).
 * Bet 1x if:
 *   • Any pair or better in the 7-card hand (rank ≥ 1)
 *   • This includes board pairs (you still have a pair, just equal with dealer)
 * Fold if:
 *   • Complete high-card miss across all 7 cards (rank = 0)
 */
export function getTurnRiverAdvice(holeCards, communityCards) {
  const allCards = [...holeCards, ...communityCards]
  const hand     = evaluate7CardHand(allCards)

  if (hand.rank >= 5) {
    return { action: '1x', reason: `${hand.description} — premium hand, always bet 1x` }
  }

  if (hand.rank === 4) {
    return { action: '1x', reason: `${hand.description} — made straight, bet 1x` }
  }

  if (hand.rank === 3) {
    return {
      action: '1x',
      reason: `${hand.description} — three of a kind, bet 1x`
    }
  }

  if (hand.rank === 2) {
    return { action: '1x', reason: `${hand.description} — two pair, bet 1x` }
  }

  if (hand.rank === 1) {
    const hUsed = holePairsMade(holeCards, communityCards)
    if (hUsed) {
      return {
        action: '1x',
        reason: `${hand.description} using your hole card — bet 1x`
      }
    }
    // Board pair — dealer also has it; hole cards are the tiebreaker
    return {
      action: '1x',
      reason: `${hand.description} (board pair) — bet 1x; your hole cards act as kickers`
    }
  }

  // rank === 0: complete high-card miss
  return {
    action: 'fold',
    reason: `${hand.description} — no pair or better anywhere; fold to cut losses`
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isTwoOvercards(holeCards, communityCards) {
  if (!communityCards.length) return false
  const maxBoard = Math.max(...communityCards.map(c => c.value))
  return holeCards[0].value > maxBoard && holeCards[1].value > maxBoard
}

/**
 * Evaluate a player decision against the GTO recommendation.
 * Returns { correct: boolean, gtoAction, playerAction, explanation }
 */
export function evaluateDecision(phase, playerAction, holeCards, communityCards) {
  let advice

  if (phase === 'PREFLOP') {
    advice = getPreFlopAdvice(holeCards)
    // Both '4x' and '3x' are treated as "bet" for accuracy purposes;
    // only '4x' is considered correct when GTO says '4x'.
    const correct = playerAction === advice.action ||
      (advice.action === '4x' && playerAction === '3x')  // 3x is suboptimal but not a "check" error
    const strictCorrect = playerAction === advice.action
    return {
      correct:       strictCorrect,
      approximate:   correct,
      gtoAction:     advice.action,
      playerAction,
      explanation:   advice.reason
    }
  }

  if (phase === 'FLOP') {
    advice = getFlopAdvice(holeCards, communityCards)
  } else {
    advice = getTurnRiverAdvice(holeCards, communityCards)
  }

  return {
    correct:     playerAction === advice.action,
    approximate: playerAction === advice.action,
    gtoAction:   advice.action,
    playerAction,
    explanation: advice.reason
  }
}
