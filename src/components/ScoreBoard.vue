<template>
  <div class="scoreboard">
    <div class="sb-header">📊 Session</div>

    <div class="bankroll" :class="bankrollClass">
      <div class="br-label">Bankroll</div>
      <div class="br-amount">${{ game.bankroll }}</div>
    </div>

    <div class="stats-grid">
      <div class="stat">
        <div class="stat-val">{{ training.handsPlayed }}</div>
        <div class="stat-lbl">Hands</div>
      </div>
      <div class="stat" :class="profitClass">
        <div class="stat-val">{{ profitSign }}${{ Math.abs(training.netProfit) }}</div>
        <div class="stat-lbl">Net P/L</div>
      </div>
      <div class="stat">
        <div class="stat-val">
          {{ training.overallStats.pct !== null ? training.overallStats.pct + '%' : '—' }}
        </div>
        <div class="stat-lbl">Accuracy</div>
      </div>
    </div>

    <!-- Accuracy per phase -->
    <div class="phase-acc">
      <div
        v-for="row in phaseRows"
        :key="row.label"
        class="phase-row"
      >
        <span class="ph-label">{{ row.label }}</span>
        <div class="ph-bar-wrap">
          <div
            class="ph-bar"
            :style="{ width: (row.pct ?? 0) + '%' }"
            :class="barClass(row.pct)"
          ></div>
        </div>
        <span class="ph-pct">{{ row.pct !== null ? row.pct + '%' : '—' }}</span>
      </div>
    </div>

    <!-- Weak spots -->
    <div v-if="training.weakSpots.length" class="weak-spots">
      <div class="ws-header">⚠ Weak Spots</div>
      <div v-for="ws in training.weakSpots" :key="ws.key" class="ws-item">
        {{ ws.name }}: {{ ws.stats.pct }}%
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore }     from '../stores/gameStore.js'
import { useTrainingStore } from '../stores/trainingStore.js'

const game     = useGameStore()
const training = useTrainingStore()

const bankrollClass = computed(() => {
  if (game.bankroll > 500) return 'positive'
  if (game.bankroll < 500) return 'negative'
  return ''
})

const profitClass = computed(() => training.netProfit >= 0 ? 'positive' : 'negative')
const profitSign  = computed(() => training.netProfit >= 0 ? '+' : '-')

const phaseRows = computed(() => [
  { label: 'Pre-Flop',   pct: training.preflopStats.pct },
  { label: 'Flop',       pct: training.flopStats.pct },
  { label: 'Turn/River', pct: training.turnRiverStats.pct }
])

function barClass(pct) {
  if (pct === null) return 'bar-neutral'
  if (pct >= 80)    return 'bar-good'
  if (pct >= 60)    return 'bar-ok'
  return 'bar-bad'
}
</script>

<style scoped>
.scoreboard {
  background: rgba(0,0,0,0.45);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px;
  padding: 14px;
  color: #fff;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 200px;
}

.sb-header {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #a5d6a7;
}

/* Bankroll */
.bankroll {
  text-align: center;
  padding: 8px;
  border-radius: 8px;
  background: rgba(255,255,255,0.06);
}

.br-label  { font-size: 0.7rem; color: rgba(255,255,255,0.5); text-transform: uppercase; }
.br-amount { font-size: 1.6rem; font-weight: 800; }

.positive .br-amount { color: #81c784; }
.negative .br-amount { color: #e57373; }

/* Stats grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.stat {
  text-align: center;
  background: rgba(255,255,255,0.05);
  border-radius: 6px;
  padding: 6px 4px;
}

.stat-val { font-size: 1.05rem; font-weight: 700; }
.stat-lbl { font-size: 0.65rem; color: rgba(255,255,255,0.5); }

.stat.positive .stat-val { color: #81c784; }
.stat.negative .stat-val { color: #e57373; }

/* Phase accuracy */
.phase-acc {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.phase-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
}

.ph-label {
  width: 68px;
  color: rgba(255,255,255,0.7);
  flex-shrink: 0;
}

.ph-bar-wrap {
  flex: 1;
  height: 6px;
  background: rgba(255,255,255,0.1);
  border-radius: 3px;
  overflow: hidden;
}

.ph-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.4s ease;
  min-width: 3px;
}

.bar-good    { background: #4caf50; }
.bar-ok      { background: #ff9800; }
.bar-bad     { background: #f44336; }
.bar-neutral { background: rgba(255,255,255,0.2); }

.ph-pct {
  width: 28px;
  text-align: right;
  color: rgba(255,255,255,0.6);
}

/* Weak spots */
.weak-spots {
  background: rgba(183,28,28,0.25);
  border: 1px solid rgba(239,83,80,0.4);
  border-radius: 6px;
  padding: 7px 9px;
}

.ws-header {
  font-size: 0.72rem;
  font-weight: 700;
  color: #ef9a9a;
  margin-bottom: 4px;
}

.ws-item {
  font-size: 0.72rem;
  color: #ffcdd2;
}
</style>
