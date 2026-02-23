<template>
  <div class="perf-chart">
    <h3 class="chart-title">📈 Performance Dashboard</h3>

    <!-- Overall accuracy gauge -->
    <div class="overall-gauge">
      <div class="gauge-ring" :style="gaugeStyle">
        <div class="gauge-inner">
          <div class="gauge-pct">{{ overall.pct !== null ? overall.pct + '%' : '—' }}</div>
          <div class="gauge-lbl">Overall</div>
        </div>
      </div>
    </div>

    <!-- Per-phase bars -->
    <div class="phase-section">
      <div class="section-title">Accuracy by Street</div>
      <div
        v-for="row in phaseRows"
        :key="row.label"
        class="bar-row"
      >
        <div class="bar-label">{{ row.label }}</div>
        <div class="bar-track">
          <div
            class="bar-fill"
            :style="{ width: (row.pct ?? 0) + '%' }"
            :class="fillClass(row.pct)"
          ></div>
          <div class="bar-target" style="left:70%">70%</div>
        </div>
        <div class="bar-meta">
          <span class="pct-val">{{ row.pct !== null ? row.pct + '%' : '—' }}</span>
          <span class="raw">{{ row.correct }}/{{ row.total }}</span>
        </div>
      </div>
    </div>

    <!-- Summary cards -->
    <div class="summary-cards">
      <div class="sum-card">
        <div class="sum-num">{{ training.handsPlayed }}</div>
        <div class="sum-lbl">Hands Played</div>
      </div>
      <div class="sum-card" :class="training.netProfit >= 0 ? 'green' : 'red'">
        <div class="sum-num">{{ training.netProfit >= 0 ? '+' : '' }}${{ training.netProfit }}</div>
        <div class="sum-lbl">Net Profit</div>
      </div>
      <div class="sum-card">
        <div class="sum-num">{{ training.overallStats.correct }}</div>
        <div class="sum-lbl">Correct Decisions</div>
      </div>
    </div>

    <!-- Weak spots panel -->
    <div v-if="training.weakSpots.length" class="weak-panel">
      <div class="weak-title">⚠ Weak Spots (&lt; 70% accuracy)</div>
      <div
        v-for="ws in training.weakSpots"
        :key="ws.key"
        class="weak-item"
      >
        <span class="wi-name">{{ ws.name }}</span>
        <span class="wi-pct" :class="fillClass(ws.stats.pct)">{{ ws.stats.pct }}%</span>
        <span class="wi-counts">({{ ws.stats.correct }}/{{ ws.stats.total }})</span>
      </div>
    </div>

    <!-- Biggest mistakes -->
    <div v-if="training.biggestMistakes.length" class="mistakes-panel">
      <div class="mistake-title">❌ Recent Mistakes</div>
      <div
        v-for="m in training.biggestMistakes"
        :key="m.id"
        class="mistake-item"
      >
        <span class="mi-phase">{{ phaseShort(m.phase) }}</span>
        <span class="mi-played">Played: <strong>{{ m.playerAction }}</strong></span>
        <span class="mi-gto">GTO: <strong>{{ m.gtoAction }}</strong></span>
      </div>
    </div>

    <div v-if="!training.handsPlayed" class="empty-state">
      Play some hands to see your performance stats here!
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useTrainingStore } from '../stores/trainingStore.js'

const training = useTrainingStore()

const overall = computed(() => training.overallStats)

const phaseRows = computed(() => [
  {
    label: 'Pre-Flop',
    ...training.preflopStats
  },
  {
    label: 'Flop',
    ...training.flopStats
  },
  {
    label: 'Turn / River',
    ...training.turnRiverStats
  }
])

const gaugeStyle = computed(() => {
  const pct = overall.value.pct ?? 0
  const color = pct >= 80 ? '#4caf50' : pct >= 60 ? '#ff9800' : '#f44336'
  return {
    '--gauge-pct': pct,
    '--gauge-color': color,
    background: `conic-gradient(${color} ${pct * 3.6}deg, rgba(255,255,255,0.1) 0deg)`
  }
})

function fillClass(pct) {
  if (pct === null || pct === undefined) return 'fill-neutral'
  if (pct >= 80) return 'fill-good'
  if (pct >= 60) return 'fill-ok'
  return 'fill-bad'
}

function phaseShort(p) {
  if (p === 'PREFLOP')    return 'Pre-Flop'
  if (p === 'FLOP')       return 'Flop'
  if (p === 'TURN_RIVER') return 'Turn/River'
  return p
}
</script>

<style scoped>
.perf-chart {
  padding: 20px;
  color: #fff;
  max-width: 680px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chart-title {
  font-size: 1.2rem;
  font-weight: 800;
  color: #a5d6a7;
  margin: 0;
}

/* Gauge */
.overall-gauge {
  display: flex;
  justify-content: center;
}

.gauge-ring {
  width: 110px;
  height: 110px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.gauge-inner {
  width: 80px;
  height: 80px;
  background: #1b5e20;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.gauge-pct { font-size: 1.4rem; font-weight: 800; }
.gauge-lbl { font-size: 0.65rem; color: rgba(255,255,255,0.5); text-transform: uppercase; }

/* Phase bars */
.section-title {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: rgba(255,255,255,0.5);
  margin-bottom: 4px;
}

.bar-row {
  display: grid;
  grid-template-columns: 90px 1fr 80px;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.bar-label { font-size: 0.85rem; color: #e0e0e0; }

.bar-track {
  position: relative;
  height: 16px;
  background: rgba(255,255,255,0.08);
  border-radius: 8px;
  overflow: visible;
}

.bar-fill {
  height: 100%;
  border-radius: 8px;
  transition: width 0.5s ease;
  min-width: 4px;
  position: relative;
  z-index: 1;
}

.fill-good    { background: linear-gradient(90deg, #2e7d32, #66bb6a); }
.fill-ok      { background: linear-gradient(90deg, #e65100, #ff9800); }
.fill-bad     { background: linear-gradient(90deg, #b71c1c, #ef5350); }
.fill-neutral { background: rgba(255,255,255,0.2); }

.bar-target {
  position: absolute;
  top: -14px;
  font-size: 0.6rem;
  color: rgba(255,255,255,0.35);
  transform: translateX(-50%);
}

.bar-track::after {
  content: '';
  position: absolute;
  top: 0;
  left: 70%;
  width: 2px;
  height: 100%;
  background: rgba(255,255,255,0.25);
  z-index: 2;
}

.bar-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.pct-val { font-size: 0.95rem; font-weight: 700; }
.raw     { font-size: 0.65rem; color: rgba(255,255,255,0.4); }

/* Summary cards */
.summary-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.sum-card {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 10px;
  padding: 12px;
  text-align: center;
}

.sum-num { font-size: 1.4rem; font-weight: 800; }
.sum-lbl { font-size: 0.68rem; color: rgba(255,255,255,0.4); text-transform: uppercase; }

.sum-card.green .sum-num { color: #81c784; }
.sum-card.red   .sum-num { color: #e57373; }

/* Weak spots */
.weak-panel {
  background: rgba(183,28,28,0.2);
  border: 1px solid rgba(239,83,80,0.35);
  border-radius: 10px;
  padding: 12px;
}

.weak-title {
  font-weight: 700;
  color: #ef9a9a;
  margin-bottom: 8px;
  font-size: 0.85rem;
}

.weak-item {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.82rem;
  padding: 3px 0;
}

.wi-name   { color: #e0e0e0; flex: 1; }
.wi-pct    { font-weight: 700; }
.wi-counts { color: rgba(255,255,255,0.4); font-size: 0.72rem; }

/* Mistakes */
.mistakes-panel {
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 10px;
  padding: 12px;
}

.mistake-title {
  font-weight: 700;
  color: #ef9a9a;
  margin-bottom: 8px;
  font-size: 0.85rem;
}

.mistake-item {
  display: flex;
  gap: 10px;
  font-size: 0.78rem;
  padding: 3px 0;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}

.mi-phase  { color: #90caf9; width: 72px; flex-shrink: 0; }
.mi-played { color: #e57373; }
.mi-gto    { color: #81c784; }

.empty-state {
  text-align: center;
  color: rgba(255,255,255,0.3);
  font-style: italic;
  padding: 20px;
}
</style>
