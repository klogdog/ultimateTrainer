<template>
  <div class="gto-panel">
    <div class="gto-header">
      <span class="gto-icon">🧠</span>
      <span>GTO Advisor</span>
    </div>

    <!-- Live advice -->
    <div v-if="advice" class="advice-box" :class="adviceClass">
      <div class="advice-action">
        <span class="action-badge" :class="adviceClass">{{ actionLabel }}</span>
      </div>
      <div class="advice-reason">{{ advice.reason }}</div>
    </div>

    <div v-else class="advice-box neutral">
      <div class="advice-reason muted">
        {{ idleMessage }}
      </div>
    </div>

    <!-- Last decision feedback -->
    <div v-if="lastDecision" class="last-decision" :class="lastDecision.correct ? 'correct' : 'wrong'">
      <div class="ld-header">
        <span>{{ lastDecision.correct ? '✅ Correct!' : '❌ Suboptimal' }}</span>
      </div>
      <div class="ld-detail">
        You played <strong>{{ lastDecision.playerAction }}</strong>,
        GTO says <strong>{{ lastDecision.gtoAction }}</strong>
      </div>
      <div class="ld-explain">{{ lastDecision.explanation }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { PHASES } from '../engine/gameEngine.js'

const game = useGameStore()

const advice = computed(() => game.gtoAdvice)
const lastDecision = computed(() => game.lastGtoAdvice)

const adviceClass = computed(() => {
  if (!advice.value) return 'neutral'
  const a = advice.value.action
  if (a === '4x' || a === '3x' || a === '2x' || a === '1x') return 'bet'
  if (a === 'fold') return 'fold'
  return 'check'
})

const actionLabel = computed(() => {
  if (!advice.value) return ''
  const a = advice.value.action
  const labels = {
    '4x': '🔥 BET 4×',
    '3x': '🔥 BET 3×',
    '2x': '🔥 BET 2×',
    '1x': '🔥 BET 1×',
    'check': '✋ CHECK',
    'fold':  '🏳 FOLD'
  }
  return labels[a] || a.toUpperCase()
})

const idleMessage = computed(() => {
  if (game.phase === PHASES.IDLE || game.phase === PHASES.BETTING) {
    return 'Place your bets and deal to receive GTO advice.'
  }
  if (game.phase === PHASES.SHOWDOWN) {
    return 'Hand complete. See your decision feedback above.'
  }
  return 'Waiting…'
})
</script>

<style scoped>
.gto-panel {
  background: rgba(0,0,0,0.45);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 12px;
  padding: 14px;
  min-width: 220px;
  color: #fff;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.gto-header {
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #a5d6a7;
  display: flex;
  align-items: center;
  gap: 6px;
}

.advice-box {
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.advice-box.bet    { background: rgba(46,125,50,0.35);  border: 1px solid #4caf50; }
.advice-box.check  { background: rgba(21,101,192,0.35); border: 1px solid #42a5f5; }
.advice-box.fold   { background: rgba(183,28,28,0.35);  border: 1px solid #ef5350; }
.advice-box.neutral{ background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); }

.advice-action {
  display: flex;
  align-items: center;
}

.action-badge {
  font-size: 1.05rem;
  font-weight: 800;
  padding: 2px 10px;
  border-radius: 20px;
}

.action-badge.bet   { background: #2e7d32; color: #fff; }
.action-badge.check { background: #1565c0; color: #fff; }
.action-badge.fold  { background: #b71c1c; color: #fff; }

.advice-reason {
  font-size: 0.8rem;
  color: #e0e0e0;
  line-height: 1.4;
}

.muted { color: rgba(255,255,255,0.4); font-style: italic; }

/* Last decision */
.last-decision {
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
}

.last-decision.correct { background: rgba(27,94,32,0.4);  border: 1px solid #66bb6a; }
.last-decision.wrong   { background: rgba(183,28,28,0.4); border: 1px solid #ef5350; }

.ld-header {
  font-weight: 700;
  font-size: 0.85rem;
}

.ld-detail { color: #e0e0e0; }
.ld-explain { color: #bdbdbd; line-height: 1.3; }
</style>
