/**
 * Pinia game store — drives the UTH game state machine.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  PHASES,
  dealNewHand,
  preflopAction,
  flopAction,
  turnRiverAction,
  resultSummary
} from '../engine/gameEngine.js'
import {
  getPreFlopAdvice,
  getFlopAdvice,
  getTurnRiverAdvice,
  evaluateDecision
} from '../engine/gtoStrategy.js'
import { useTrainingStore } from './trainingStore.js'

export const useGameStore = defineStore('game', () => {
  // ── State ──────────────────────────────────────────────────────────────────
  const phase            = ref(PHASES.IDLE)
  const playerCards      = ref([])
  const dealerCards      = ref([])
  const communityCards   = ref([])
  const ante             = ref(10)
  const blind            = ref(10)
  const trips            = ref(0)
  const playBet          = ref(0)
  const playBetMultiplier = ref(0)
  const folded           = ref(false)
  const result           = ref(null)
  const bankroll         = ref(500)
  const handState        = ref(null)   // raw engine state object
  const lastGtoAdvice    = ref(null)
  const pendingGtoPhase  = ref(null)   // phase at which last advice was given
  const resultMsg        = ref('')

  // ── Computed ───────────────────────────────────────────────────────────────
  const isIdle       = computed(() => phase.value === PHASES.IDLE)
  const isBetting    = computed(() => phase.value === PHASES.BETTING)
  const isPreflop    = computed(() => phase.value === PHASES.PREFLOP)
  const isFlop       = computed(() => phase.value === PHASES.FLOP)
  const isTurnRiver  = computed(() => phase.value === PHASES.TURN_RIVER)
  const isShowdown   = computed(() => phase.value === PHASES.SHOWDOWN)
  const inProgress   = computed(() => ![PHASES.IDLE, PHASES.BETTING, PHASES.SHOWDOWN].includes(phase.value))

  const gtoAdvice = computed(() => {
    if (isPreflop.value && playerCards.value.length === 2) {
      return getPreFlopAdvice(playerCards.value)
    }
    if (isFlop.value) {
      return getFlopAdvice(playerCards.value, communityCards.value)
    }
    if (isTurnRiver.value) {
      return getTurnRiverAdvice(playerCards.value, communityCards.value)
    }
    return null
  })

  const totalBetCost = computed(() =>
    ante.value + blind.value + trips.value + playBet.value
  )

  // ── Actions ────────────────────────────────────────────────────────────────

  function startBetting() {
    phase.value = PHASES.BETTING
    result.value = null
    resultMsg.value = ''
  }

  function deal() {
    if (bankroll.value < ante.value + blind.value + trips.value) {
      alert('Not enough chips!')
      return
    }
    bankroll.value -= (ante.value + blind.value + trips.value)

    const state = dealNewHand(ante.value, trips.value)
    _applyState(state)
  }

  function doPreflop(action) {
    if (!handState.value) return
    const training = useTrainingStore()
    const decision = evaluateDecision('PREFLOP', action, playerCards.value, communityCards.value)
    training.recordDecision({ phase: 'PREFLOP', ...decision })
    lastGtoAdvice.value  = decision
    pendingGtoPhase.value = 'PREFLOP'

    const newState = preflopAction(handState.value, action)
    _applyState(newState)
    if (newState.result) _handleResult(newState.result)
  }

  function doFlop(action) {
    if (!handState.value) return
    const training = useTrainingStore()
    const decision = evaluateDecision('FLOP', action, playerCards.value, communityCards.value)
    training.recordDecision({ phase: 'FLOP', ...decision })
    lastGtoAdvice.value  = decision
    pendingGtoPhase.value = 'FLOP'

    const newState = flopAction(handState.value, action)
    _applyState(newState)
    if (newState.result) _handleResult(newState.result)
  }

  function doTurnRiver(action) {
    if (!handState.value) return
    const training = useTrainingStore()
    const decision = evaluateDecision('TURN_RIVER', action, playerCards.value, communityCards.value)
    training.recordDecision({ phase: 'TURN_RIVER', ...decision })
    lastGtoAdvice.value  = decision
    pendingGtoPhase.value = 'TURN_RIVER'

    const newState = turnRiverAction(handState.value, action)
    _applyState(newState)
    if (newState.result) _handleResult(newState.result)
  }

  function nextHand() {
    phase.value = PHASES.BETTING
    result.value = null
    resultMsg.value = ''
    lastGtoAdvice.value = null
    pendingGtoPhase.value = null
    playerCards.value    = []
    dealerCards.value    = []
    communityCards.value = []
    playBet.value        = 0
    playBetMultiplier.value = 0
    folded.value         = false
    handState.value      = null
  }

  function reset() {
    bankroll.value = 500
    phase.value    = PHASES.IDLE
    result.value   = null
    resultMsg.value = ''
    lastGtoAdvice.value = null
    playerCards.value = []
    dealerCards.value = []
    communityCards.value = []
    playBet.value = 0
    handState.value = null
    useTrainingStore().resetSession()
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  function _applyState(s) {
    handState.value        = s
    phase.value            = s.phase
    playerCards.value      = s.playerCards
    dealerCards.value      = s.dealerCards
    communityCards.value   = s.communityCards
    ante.value             = s.ante
    blind.value            = s.blind
    trips.value            = s.trips
    playBet.value          = s.playBet
    playBetMultiplier.value = s.playBetMultiplier
    folded.value           = s.folded
    result.value           = s.result
  }

  function _handleResult(res) {
    // Credit winnings back to bankroll
    // Player already paid ante+blind+trips at deal time.
    // net = profit from this hand; we add that back.
    // We also need to return the play bet if player didn't fold and won/pushed.
    bankroll.value += resolveNetBankroll(res, handState.value)
    resultMsg.value = resultSummary(res)
    useTrainingStore().recordHand({
      playerCards:    playerCards.value,
      dealerCards:    dealerCards.value,
      communityCards: communityCards.value,
      result:         res,
      ante:           ante.value,
      playBetMultiplier: playBetMultiplier.value
    })
  }

  return {
    // state
    phase, playerCards, dealerCards, communityCards,
    ante, blind, trips, playBet, playBetMultiplier,
    folded, result, bankroll, lastGtoAdvice, resultMsg,
    // computed
    isIdle, isBetting, isPreflop, isFlop, isTurnRiver, isShowdown, inProgress,
    gtoAdvice, totalBetCost,
    // actions
    startBetting, deal, doPreflop, doFlop, doTurnRiver, nextHand, reset
  }
})

/**
 * Calculate chips to add back to bankroll after hand resolution.
 *
 * At deal() the player already paid: ante + blind + trips.
 * The play bet (p) was NEVER deducted from bankroll during the hand.
 *
 * Strategy:
 *   total_return = sum of (original_bet + profit/loss) for each wager
 *   Then subtract p because p was never deducted (we deduct it virtually here).
 *
 * For a win:  original + profit; for a push: original + 0; for a loss: 0.
 */
function resolveNetBankroll(res, state) {
  const { ante: a, blind: b, trips: t, playBet: p } = state

  // ── Trips return: always independent of main hand ──────────────────────
  // t was pre-paid at deal.  Return original + profit if won, 0 if lost.
  const tripsReturn = (t > 0 && res.tripsResult.won)
    ? t + res.tripsResult.winnings
    : 0

  if (res.folded) {
    // Ante + blind are forfeited (already paid). Play bet was never placed.
    return tripsReturn
  }

  // ── Main hand returns ──────────────────────────────────────────────────
  // breakdown amounts are PROFIT (+) / PUSH (0) / LOSS (-original):
  const anteProfit  = res.breakdown.find(x => x.label === 'Ante')?.amount  ?? 0
  const blindProfit = res.breakdown.find(x => x.label === 'Blind')?.amount ?? 0
  const playProfit  = res.breakdown.find(x => x.label === 'Play')?.amount  ?? 0

  // What the player physically gets back from each bet:
  const anteReturn  = a + anteProfit   // 0 on loss, a on push/unqualified, 2a on win+qualified
  const blindReturn = b + blindProfit  // 0 on loss, b on push, b+bonus on win+straight+
  const playReturn  = p + playProfit   // 0 on loss, p on push/tie, 2p on win

  // Total returned to bankroll.
  // We subtract p because it was never actually deducted from bankroll at bet time.
  const total = anteReturn + blindReturn + playReturn + tripsReturn - p

  return total
}
