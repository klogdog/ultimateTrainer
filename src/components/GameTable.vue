<template>
  <div class="table-wrapper">
    <!-- ═══ TOP RAIL — Dealer ════════════════════════════════════════════ -->
    <div class="dealer-area">
      <div class="area-label">Dealer</div>
      <div class="cards-row">
        <CardDisplay
          v-for="(card, i) in dealerCardSlots"
          :key="'d' + i"
          :card="card.card"
          :face-down="card.faceDown"
        />
      </div>
      <div v-if="isShowdown && result" class="hand-badge dealer-badge">
        {{ result.dealerHand?.description ?? '—' }}
        <span v-if="!result.dealerQualified && !result.folded" class="unq-badge">Did not qualify</span>
      </div>
    </div>

    <!-- ═══ COMMUNITY CARDS ══════════════════════════════════════════════ -->
    <div class="community-area">
      <div class="area-label">Community Cards</div>
      <div class="cards-row">
        <!-- Flop 1-3 -->
        <CardDisplay
          v-for="i in 3"
          :key="'c' + i"
          :card="communitySlot(i - 1)"
          :face-down="false"
        />
        <!-- Separator dot -->
        <div class="card-sep">●</div>
        <!-- Turn -->
        <CardDisplay
          :card="communitySlot(3)"
          :face-down="false"
        />
        <!-- River -->
        <CardDisplay
          :card="communitySlot(4)"
          :face-down="false"
        />
      </div>
      <!-- Phase indicator banner -->
      <div class="phase-banner" :class="'phase-' + phase.toLowerCase()">
        {{ phaseBanner }}
      </div>
    </div>

    <!-- ═══ BET MARKERS ══════════════════════════════════════════════════ -->
    <div v-if="!isIdle && !isBetting" class="bet-markers">
      <div class="bet-chip">
        <div class="chip ante">A<br/><small>${{ game.ante }}</small></div>
        <span>Ante</span>
      </div>
      <div class="bet-chip">
        <div class="chip blind">B<br/><small>${{ game.blind }}</small></div>
        <span>Blind</span>
      </div>
      <div v-if="game.trips > 0" class="bet-chip">
        <div class="chip trips">T<br/><small>${{ game.trips }}</small></div>
        <span>Trips</span>
      </div>
      <div v-if="game.playBet > 0" class="bet-chip">
        <div class="chip play">{{ game.playBetMultiplier }}×<br/><small>${{ game.playBet }}</small></div>
        <span>Play</span>
      </div>
    </div>

    <!-- ═══ PLAYER AREA ══════════════════════════════════════════════════ -->
    <div class="player-area">
      <div class="cards-row">
        <CardDisplay
          v-for="(card, i) in playerCardSlots"
          :key="'p' + i"
          :card="card.card"
          :face-down="card.faceDown"
        />
      </div>
      <div v-if="isShowdown && result && !result.folded" class="hand-badge player-badge">
        {{ result.playerHand?.description ?? '—' }}
      </div>
      <div class="area-label">You</div>
    </div>

    <!-- ═══ SHOWDOWN RESULT ══════════════════════════════════════════════ -->
    <transition name="result-fade">
      <div v-if="isShowdown && result" class="result-overlay" :class="resultClass">
        <div class="result-title">{{ resultTitle }}</div>
        <div class="result-msg">{{ game.resultMsg }}</div>
        <div class="result-breakdown">
          <div
            v-for="item in result.breakdown"
            :key="item.label"
            class="rb-item"
            :class="item.amount > 0 ? 'pos' : item.amount < 0 ? 'neg' : 'push'"
          >
            <span>{{ item.label }}</span>
            <span>{{ item.amount > 0 ? '+' : '' }}${{ item.amount }}</span>
          </div>
        </div>
        <div class="result-total" :class="result.net >= 0 ? 'pos' : 'neg'">
          Net: {{ result.net >= 0 ? '+' : '' }}${{ result.net }}
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import CardDisplay from './CardDisplay.vue'
import { useGameStore } from '../stores/gameStore.js'
import { PHASES } from '../engine/gameEngine.js'

const game = useGameStore()

const phase      = computed(() => game.phase)
const isIdle     = computed(() => game.phase === PHASES.IDLE)
const isBetting  = computed(() => game.phase === PHASES.BETTING)
const isShowdown = computed(() => game.phase === PHASES.SHOWDOWN)
const result     = computed(() => game.result)

// ── Card slot helpers ──────────────────────────────────────────────────────

const EMPTY_SLOT = { card: null, faceDown: false }

const dealerCardSlots = computed(() => {
  const slots = [EMPTY_SLOT, EMPTY_SLOT]
  const cards = game.dealerCards
  if (!cards.length) return slots

  const reveal = isShowdown.value && !game.folded

  return [
    { card: cards[0] ?? null, faceDown: !reveal },
    { card: cards[1] ?? null, faceDown: !reveal }
  ]
})

const playerCardSlots = computed(() => {
  const cards = game.playerCards
  if (!cards.length) return [EMPTY_SLOT, EMPTY_SLOT]
  return [
    { card: cards[0] ?? null, faceDown: false },
    { card: cards[1] ?? null, faceDown: false }
  ]
})

function communitySlot(idx) {
  return game.communityCards[idx] ?? null
}

// ── Phase banner ───────────────────────────────────────────────────────────

const phaseBanner = computed(() => {
  const map = {
    [PHASES.IDLE]:       '— Idle —',
    [PHASES.BETTING]:    '📋 Place Your Bets',
    [PHASES.PREFLOP]:    '🃏 Pre-Flop — Make Your Decision',
    [PHASES.FLOP]:       '🌊 Flop — 3 Community Cards Revealed',
    [PHASES.TURN_RIVER]: '🔄 Turn + River — Final Decision',
    [PHASES.SHOWDOWN]:   '🎯 Showdown'
  }
  return map[phase.value] ?? phase.value
})

// ── Result overlay ──────────────────────────────────────────────────────────

const resultClass = computed(() => {
  if (!result.value) return ''
  if (result.value.folded)    return 'res-fold'
  if (result.value.tie)       return 'res-tie'
  if (result.value.playerWon) return 'res-win'
  return 'res-lose'
})

const resultTitle = computed(() => {
  if (!result.value) return ''
  if (result.value.folded)    return '🏳 Folded'
  if (result.value.tie)       return '🤝 Push'
  if (result.value.playerWon) return '🏆 You Win!'
  return '💀 Dealer Wins'
})
</script>

<style scoped>
.table-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 16px 10px 10px;
  min-height: 360px;
}

/* Area labels */
.area-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: rgba(255,255,255,0.35);
  text-align: center;
  margin-bottom: 4px;
}

/* Card rows */
.cards-row {
  display: flex;
  gap: 8px;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
}

.card-sep {
  color: rgba(255,255,255,0.2);
  font-size: 0.6rem;
  margin: 0 2px;
}

/* Areas */
.dealer-area,
.player-area,
.community-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
}

/* Phase banner */
.phase-banner {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 4px 14px;
  border-radius: 20px;
  margin-top: 4px;
  text-align: center;
}

.phase-idle,
.phase-betting       { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.5); }
.phase-preflop       { background: rgba(21,101,192,0.5);   color: #90caf9; border: 1px solid #42a5f5; }
.phase-flop          { background: rgba(27,94,32,0.5);     color: #a5d6a7; border: 1px solid #66bb6a; }
.phase-turn_river    { background: rgba(230,81,0,0.5);     color: #ffcc80; border: 1px solid #ff9800; }
.phase-showdown      { background: rgba(74,20,140,0.5);    color: #ce93d8; border: 1px solid #ab47bc; }

/* Bet markers */
.bet-markers {
  display: flex;
  gap: 10px;
  justify-content: center;
  align-items: center;
}

.bet-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  font-size: 0.65rem;
  color: rgba(255,255,255,0.5);
}

.chip {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 0.75rem;
  line-height: 1.1;
  border: 3px dashed rgba(255,255,255,0.4);
  text-align: center;
}

.chip small { font-size: 0.6rem; font-weight: 400; }

.chip.ante   { background: #1a237e; border-color: #7986cb; color: #c5cae9; }
.chip.blind  { background: #1b5e20; border-color: #66bb6a; color: #c8e6c9; }
.chip.trips  { background: #4a148c; border-color: #ab47bc; color: #e1bee7; }
.chip.play   { background: #bf360c; border-color: #ff7043; color: #ffccbc; }

/* Hand badges */
.hand-badge {
  font-size: 0.78rem;
  color: #fff;
  background: rgba(0,0,0,0.5);
  border-radius: 20px;
  padding: 3px 10px;
  text-align: center;
}

.unq-badge {
  margin-left: 6px;
  font-size: 0.68rem;
  color: #ffcc02;
  background: rgba(0,0,0,0.4);
  padding: 1px 6px;
  border-radius: 10px;
}

/* Result overlay */
.result-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-radius: 16px;
  padding: 18px 22px;
  min-width: 240px;
  max-width: 340px;
  text-align: center;
  z-index: 10;
  backdrop-filter: blur(4px);
  border: 2px solid rgba(255,255,255,0.15);
  pointer-events: none;
}

.res-win  { background: rgba(27,94,32,0.92);  border-color: #66bb6a; }
.res-lose { background: rgba(183,28,28,0.92); border-color: #ef5350; }
.res-fold { background: rgba(230,81,0,0.92);  border-color: #ff9800; }
.res-tie  { background: rgba(21,101,192,0.92); border-color: #42a5f5; }

.result-title {
  font-size: 1.6rem;
  font-weight: 900;
  color: #fff;
  margin-bottom: 4px;
}

.result-msg {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.75);
  margin-bottom: 10px;
  line-height: 1.3;
}

.result-breakdown {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 8px;
  border-top: 1px solid rgba(255,255,255,0.2);
  padding-top: 8px;
}

.rb-item {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  padding: 1px 4px;
}

.rb-item.pos  { color: #a5d6a7; }
.rb-item.neg  { color: #ef9a9a; }
.rb-item.push { color: rgba(255,255,255,0.5); }

.result-total {
  font-size: 1.1rem;
  font-weight: 800;
  border-top: 1px solid rgba(255,255,255,0.2);
  padding-top: 6px;
}

.result-total.pos { color: #81c784; }
.result-total.neg { color: #ef9a9a; }

/* Transitions */
.result-fade-enter-active { transition: all 0.3s ease; }
.result-fade-leave-active { transition: all 0.2s ease; }
.result-fade-enter-from  { opacity: 0; transform: translate(-50%, -45%); }
.result-fade-leave-to    { opacity: 0; transform: translate(-50%, -55%); }
</style>
