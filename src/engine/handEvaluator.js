/**
 * Complete 7-card hand evaluator for Ultimate Texas Hold'em.
 * Evaluates the best 5-card hand from any 7 (or fewer) cards.
 * Hand ranks: 0=High Card, 1=Pair, 2=Two Pair, 3=Trips, 4=Straight,
 *             5=Flush, 6=Full House, 7=Quads, 8=Straight Flush, 9=Royal Flush
 */

export const RANK_NAMES = {
  14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack', 10: 'Ten',
  9: 'Nine', 8: 'Eight', 7: 'Seven', 6: 'Six', 5: 'Five',
  4: 'Four', 3: 'Three', 2: 'Two'
}

export const HAND_NAMES = {
  9: 'Royal Flush', 8: 'Straight Flush', 7: 'Four of a Kind',
  6: 'Full House', 5: 'Flush', 4: 'Straight', 3: 'Three of a Kind',
  2: 'Two Pair', 1: 'Pair', 0: 'High Card'
}

// Generate all C(n, k) combinations
function getCombinations(arr, k) {
  if (k === 0) return [[]]
  if (arr.length < k) return []
  const result = []
  for (let i = 0; i <= arr.length - k; i++) {
    const sub = getCombinations(arr.slice(i + 1), k - 1)
    for (const combo of sub) result.push([arr[i], ...combo])
  }
  return result
}

/**
 * Evaluate a exactly 5-card hand.
 * Returns { rank, description, tiebreaker }
 */
function evaluate5CardHand(cards) {
  // Sort values descending
  const values = cards.map(c => c.value).sort((a, b) => b - a)
  const suits  = cards.map(c => c.suit)

  const isFlush = suits.every(s => s === suits[0])

  // Straight detection (requires exactly 5 unique values)
  const uniqueVals = [...new Set(values)].sort((a, b) => b - a)
  let isStraight = false
  let straightHigh = 0

  if (uniqueVals.length === 5) {
    if (uniqueVals[0] - uniqueVals[4] === 4) {
      isStraight  = true
      straightHigh = uniqueVals[0]
    }
    // Wheel: A-2-3-4-5 (Ace plays as 1)
    if (
      uniqueVals[0] === 14 && uniqueVals[1] === 5 &&
      uniqueVals[2] === 4  && uniqueVals[3] === 3 && uniqueVals[4] === 2
    ) {
      isStraight  = true
      straightHigh = 5
    }
  }

  // Frequency groups sorted by count desc, then value desc
  const freq = {}
  for (const v of values) freq[v] = (freq[v] || 0) + 1
  const groups = Object.entries(freq)
    .map(([v, c]) => ({ val: parseInt(v), cnt: c }))
    .sort((a, b) => b.cnt - a.cnt || b.val - a.val)

  const topCount = groups[0].cnt

  // ── Straight Flush / Royal Flush ────────────────────────────────────────
  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return { rank: 9, description: 'Royal Flush', tiebreaker: [9, 14] }
    }
    return {
      rank: 8,
      description: `Straight Flush, ${RANK_NAMES[straightHigh]} High`,
      tiebreaker: [8, straightHigh]
    }
  }

  // ── Four of a Kind ──────────────────────────────────────────────────────
  if (topCount === 4) {
    const quad   = groups[0].val
    const kicker = groups[1].val
    return {
      rank: 7,
      description: `Four of a Kind, ${RANK_NAMES[quad]}s`,
      tiebreaker: [7, quad, kicker]
    }
  }

  // ── Full House ──────────────────────────────────────────────────────────
  if (topCount === 3 && groups[1] && groups[1].cnt === 2) {
    const trips = groups[0].val
    const pair  = groups[1].val
    return {
      rank: 6,
      description: `Full House, ${RANK_NAMES[trips]}s full of ${RANK_NAMES[pair]}s`,
      tiebreaker: [6, trips, pair]
    }
  }

  // ── Flush ───────────────────────────────────────────────────────────────
  if (isFlush) {
    return {
      rank: 5,
      description: `Flush, ${RANK_NAMES[values[0]]} High`,
      tiebreaker: [5, ...values]
    }
  }

  // ── Straight ────────────────────────────────────────────────────────────
  if (isStraight) {
    return {
      rank: 4,
      description: `Straight, ${RANK_NAMES[straightHigh]} High`,
      tiebreaker: [4, straightHigh]
    }
  }

  // ── Three of a Kind ──────────────────────────────────────────────────────
  if (topCount === 3) {
    const trips   = groups[0].val
    const kickers = groups.filter(g => g.cnt === 1).map(g => g.val)
    return {
      rank: 3,
      description: `Three of a Kind, ${RANK_NAMES[trips]}s`,
      tiebreaker: [3, trips, ...kickers]
    }
  }

  // ── Two Pair ────────────────────────────────────────────────────────────
  if (topCount === 2 && groups[1] && groups[1].cnt === 2) {
    const pairs  = groups.filter(g => g.cnt === 2).map(g => g.val).sort((a, b) => b - a)
    const kicker = groups.find(g => g.cnt === 1)?.val ?? 0
    return {
      rank: 2,
      description: `Two Pair, ${RANK_NAMES[pairs[0]]}s and ${RANK_NAMES[pairs[1]]}s`,
      tiebreaker: [2, pairs[0], pairs[1], kicker]
    }
  }

  // ── Pair ─────────────────────────────────────────────────────────────────
  if (topCount === 2) {
    const pair    = groups[0].val
    const kickers = groups.filter(g => g.cnt === 1).map(g => g.val)
    return {
      rank: 1,
      description: `Pair of ${RANK_NAMES[pair]}s`,
      tiebreaker: [1, pair, ...kickers]
    }
  }

  // ── High Card ────────────────────────────────────────────────────────────
  return {
    rank: 0,
    description: `High Card, ${RANK_NAMES[values[0]]}`,
    tiebreaker: [0, ...values]
  }
}

/**
 * Compare two evaluated hands.
 * Returns: 1 if h1 > h2, -1 if h1 < h2, 0 if equal
 */
export function compareHands(h1, h2) {
  const tb1 = h1.tiebreaker
  const tb2 = h2.tiebreaker
  for (let i = 0; i < Math.max(tb1.length, tb2.length); i++) {
    const a = tb1[i] ?? 0
    const b = tb2[i] ?? 0
    if (a > b) return 1
    if (a < b) return -1
  }
  return 0
}

/**
 * Evaluate the best 5-card hand from an array of 5–7 Card objects.
 * Returns { rank, description, tiebreaker }
 */
export function evaluate7CardHand(cards) {
  if (!cards || cards.length < 2) {
    return { rank: -1, description: 'Not enough cards', tiebreaker: [-1] }
  }
  if (cards.length <= 5) {
    // Pad to 5 with placeholder if needed, or just evaluate as-is
    if (cards.length === 5) return evaluate5CardHand(cards)
    // Fewer than 5: try best from available
    const combos = getCombinations(cards, Math.min(cards.length, 5))
    if (combos.length === 0) return { rank: -1, description: 'Not enough cards', tiebreaker: [-1] }
    let best = null
    for (const combo of combos) {
      const ev = evaluate5CardHand(combo)
      if (!best || compareHands(ev, best) > 0) best = ev
    }
    return best
  }

  // Standard case: 6 or 7 cards → all C(n,5) combinations
  const combos = getCombinations(cards, 5)
  let best = null
  for (const combo of combos) {
    const ev = evaluate5CardHand(combo)
    if (!best || compareHands(ev, best) > 0) best = ev
  }
  return best
}

/**
 * Check if at least one hole card contributes to a pair-or-better made hand.
 * Covers: hole pair, hole card pairing board card, and trips/quads.
 */
export function holePairsMade(holeCards, communityCards) {
  const h1 = holeCards[0].value
  const h2 = holeCards[1].value

  if (h1 === h2) return true // pocket pair

  for (const c of communityCards) {
    if (c.value === h1 || c.value === h2) return true
  }
  return false
}

/**
 * Count the number of straight-draw outs (cards remaining in deck that complete a straight).
 * Assumes cards contains all currently-visible cards.
 */
export function countStraightOuts(cards) {
  const cardVals = [...new Set(cards.map(c => c.value))]
  const hasAce   = cardVals.includes(14)
  const vals     = hasAce ? [...cardVals, 1] : [...cardVals]
  const valSet   = new Set(vals)

  const outValues = new Set()

  for (let low = 1; low <= 10; low++) {
    const window = [low, low + 1, low + 2, low + 3, low + 4]
    const hits   = window.filter(v => valSet.has(v))
    if (hits.length === 4) {
      const missing = window.find(v => !valSet.has(v))
      if (missing !== undefined) {
        const normalVal = missing === 1 ? 14 : missing
        if (!cardVals.includes(normalVal)) {
          outValues.add(normalVal)
        }
      }
    }
  }

  return outValues.size * 4
}

/**
 * Return the suit (S/H/D/C) if any hole card participates in a 4+ card flush draw,
 * or null if no flush draw exists involving hole cards.
 */
export function getFlushDrawSuit(holeCards, allCards) {
  const suitCounts = {}
  for (const c of allCards) suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1

  for (const h of holeCards) {
    if ((suitCounts[h.suit] ?? 0) >= 4) return h.suit
  }
  return null
}
