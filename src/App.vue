<template>
  <div class="app-shell">
    <!-- ═══ Header ══════════════════════════════════════════════════════ -->
    <header class="app-header">
      <div class="logo">
        ♠ UTH Trainer
      </div>
      <nav class="tab-nav">
        <button
          v-for="t in tabs"
          :key="t.id"
          class="tab-btn"
          :class="{ active: activeTab === t.id }"
          @click="activeTab = t.id"
        >
          {{ t.label }}
        </button>
      </nav>
      <button class="reset-btn" @click="game.reset()" title="Reset session">↺ Reset</button>
    </header>

    <!-- ═══ Main ═════════════════════════════════════════════════════════ -->
    <main class="app-main">

      <!-- GAME TAB -->
      <template v-if="activeTab === 'game'">
        <div class="game-layout">
          <!-- Left: GTO advisor + scoreboard -->
          <aside class="side-panel left-panel">
            <GtoAdvisor />
            <ScoreBoard />
          </aside>

          <!-- Centre: table + controls -->
          <section class="centre-panel">
            <div class="felt-table">
              <GameTable />
            </div>
            <div class="controls-bar">
              <BettingControls />
            </div>
          </section>
        </div>
      </template>

      <!-- HISTORY TAB -->
      <template v-else-if="activeTab === 'history'">
        <div class="tab-content">
          <HandHistory />
        </div>
      </template>

      <!-- PERFORMANCE TAB -->
      <template v-else-if="activeTab === 'perf'">
        <div class="tab-content">
          <PerformanceChart />
        </div>
      </template>

    </main>

    <!-- ═══ Footer ═══════════════════════════════════════════════════════ -->
    <footer class="app-footer">
      Ultimate Texas Hold'em Trainer — For educational use only.
      This tool teaches GTO strategy, not gambling.
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useGameStore } from './stores/gameStore.js'
import GameTable        from './components/GameTable.vue'
import BettingControls  from './components/BettingControls.vue'
import GtoAdvisor       from './components/GtoAdvisor.vue'
import ScoreBoard       from './components/ScoreBoard.vue'
import PerformanceChart from './components/PerformanceChart.vue'
import HandHistory      from './components/HandHistory.vue'

const game = useGameStore()

const activeTab = ref('game')
const tabs = [
  { id: 'game',    label: '🃏 Game' },
  { id: 'history', label: '📜 History' },
  { id: 'perf',    label: '📈 Performance' }
]
</script>

<style scoped>
/* ── App shell ─────────────────────────────────────────────────────────── */
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(ellipse at 50% 30%, #1b5e20 0%, #0a3d0a 60%, #051a05 100%);
}

/* ── Header ────────────────────────────────────────────────────────────── */
.app-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 20px;
  background: rgba(0,0,0,0.5);
  border-bottom: 1px solid rgba(255,255,255,0.08);
  flex-shrink: 0;
}

.logo {
  font-size: 1.2rem;
  font-weight: 900;
  color: #a5d6a7;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.tab-nav {
  display: flex;
  gap: 4px;
  flex: 1;
  justify-content: center;
}

.tab-btn {
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.12);
  color: rgba(255,255,255,0.6);
  border-radius: 8px;
  padding: 6px 16px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.tab-btn:hover  { background: rgba(255,255,255,0.14); color: #fff; }
.tab-btn.active { background: #2e7d32; border-color: #4caf50; color: #fff; }

.reset-btn {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  color: rgba(255,255,255,0.45);
  border-radius: 6px;
  padding: 6px 12px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}

.reset-btn:hover { background: rgba(183,28,28,0.3); color: #ef9a9a; border-color: #ef5350; }

/* ── Main ──────────────────────────────────────────────────────────────── */
.app-main {
  flex: 1;
  overflow-y: auto;
}

/* Game layout */
.game-layout {
  display: flex;
  gap: 12px;
  padding: 12px;
  min-height: calc(100vh - 100px);
  align-items: flex-start;
}

.side-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-shrink: 0;
  width: 220px;
}

.centre-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
}

/* Felt table */
.felt-table {
  background: radial-gradient(ellipse at 50% 50%, #1b5e20 0%, #145214 50%, #0d3b0d 100%);
  border-radius: 80px;
  border: 6px solid #5d4037;
  box-shadow:
    inset 0 0 40px rgba(0,0,0,0.4),
    0 6px 30px rgba(0,0,0,0.6);
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.controls-bar {
  margin-top: 14px;
  display: flex;
  justify-content: center;
}

/* Tab content panels */
.tab-content {
  padding: 12px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
}

/* ── Footer ────────────────────────────────────────────────────────────── */
.app-footer {
  text-align: center;
  font-size: 0.68rem;
  color: rgba(255,255,255,0.2);
  padding: 8px;
  background: rgba(0,0,0,0.3);
  border-top: 1px solid rgba(255,255,255,0.05);
  flex-shrink: 0;
}

/* ── Responsive ────────────────────────────────────────────────────────── */
@media (max-width: 800px) {
  .game-layout {
    flex-direction: column;
    padding: 8px;
  }
  .side-panel {
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
  }
  .side-panel > * {
    flex: 1;
    min-width: 180px;
  }
  .felt-table {
    border-radius: 20px;
    min-height: 320px;
  }
}
</style>
