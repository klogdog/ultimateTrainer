/**
 * Pinia training store — tracks session statistics, decision accuracy,
 * hand history, and weak-spot analysis.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useTrainingStore = defineStore('training', () => {
  // ── Per-session stats ──────────────────────────────────────────────────────
  const decisions   = ref([])   // { id, phase, gtoAction, playerAction, correct, explanation, timestamp }
  const handHistory = ref([])   // { id, playerCards, dealerCards, communityCards, result, ante, decisions }

  let _decisionId = 0
  let _handId     = 0
  const _pendingDecisions = []  // decisions for the current hand (flushed on recordHand)

  // ── Record a single decision ───────────────────────────────────────────────
  function recordDecision(payload) {
    const entry = {
      id:          ++_decisionId,
      phase:       payload.phase,           // 'PREFLOP' | 'FLOP' | 'TURN_RIVER'
      gtoAction:   payload.gtoAction,
      playerAction: payload.playerAction,
      correct:     payload.correct,
      explanation: payload.explanation,
      timestamp:   Date.now()
    }
    decisions.value.push(entry)
    _pendingDecisions.push(entry)
  }

  // ── Record a completed hand ────────────────────────────────────────────────
  function recordHand(payload) {
    handHistory.value.unshift({
      id:             ++_handId,
      playerCards:    payload.playerCards.map(c => c.toString()),
      dealerCards:    payload.dealerCards.map(c => c.toString()),
      communityCards: payload.communityCards.map(c => c.toString()),
      result:         {
        folded:          payload.result.folded,
        playerWon:       payload.result.playerWon,
        tie:             payload.result.tie,
        dealerQualified: payload.result.dealerQualified,
        playerHandDesc:  payload.result.playerHand?.description ?? '—',
        dealerHandDesc:  payload.result.dealerHand?.description ?? '—',
        net:             payload.result.net,
        breakdown:       payload.result.breakdown
      },
      ante:              payload.ante,
      playBetMultiplier: payload.playBetMultiplier,
      decisions:         [..._pendingDecisions]
    })
    _pendingDecisions.length = 0  // clear for next hand
  }

  // ── Computed stats ─────────────────────────────────────────────────────────
  const handsPlayed = computed(() => handHistory.value.length)

  const netProfit = computed(() =>
    handHistory.value.reduce((sum, h) => sum + (h.result.net ?? 0), 0)
  )

  function phaseStats(phaseName) {
    const rows = decisions.value.filter(d => d.phase === phaseName)
    const correct = rows.filter(d => d.correct).length
    return { total: rows.length, correct, pct: rows.length ? Math.round(correct / rows.length * 100) : null }
  }

  const preflopStats   = computed(() => phaseStats('PREFLOP'))
  const flopStats      = computed(() => phaseStats('FLOP'))
  const turnRiverStats = computed(() => phaseStats('TURN_RIVER'))

  const overallStats = computed(() => {
    const total   = decisions.value.length
    const correct = decisions.value.filter(d => d.correct).length
    return { total, correct, pct: total ? Math.round(correct / total * 100) : null }
  })

  // Weak spots: any phase with < 70% accuracy and ≥ 3 decisions
  const weakSpots = computed(() => {
    const phases = [
      { name: 'Pre-Flop',   key: 'PREFLOP',    stats: preflopStats.value },
      { name: 'Flop',       key: 'FLOP',       stats: flopStats.value },
      { name: 'Turn/River', key: 'TURN_RIVER', stats: turnRiverStats.value }
    ]
    return phases.filter(p => p.stats.total >= 3 && (p.stats.pct ?? 100) < 70)
  })

  // Biggest mistakes: wrong decisions sorted by phase importance
  const biggestMistakes = computed(() => {
    return decisions.value
      .filter(d => !d.correct)
      .slice()
      .reverse()
      .slice(0, 10)
  })

  // Recent 5 decisions (for scoreboard)
  const recentDecisions = computed(() =>
    decisions.value.slice().reverse().slice(0, 5)
  )

  // ── Reset ──────────────────────────────────────────────────────────────────
  function resetSession() {
    decisions.value   = []
    handHistory.value = []
    _pendingDecisions.length = 0
    _decisionId = 0
    _handId     = 0
  }

  return {
    decisions,
    handHistory,
    handsPlayed,
    netProfit,
    preflopStats,
    flopStats,
    turnRiverStats,
    overallStats,
    weakSpots,
    biggestMistakes,
    recentDecisions,
    recordDecision,
    recordHand,
    resetSession
  }
})
