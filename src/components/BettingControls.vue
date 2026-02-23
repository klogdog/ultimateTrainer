<template>
  <div class="controls">
    <!-- ── IDLE ───────────────────────────────────────────────────────── -->
    <template v-if="phase === 'IDLE'">
      <button class="btn btn-primary big" @click="game.startBetting()">
        🃏 Start Playing
      </button>
    </template>

    <!-- ── BETTING ───────────────────────────────────────────────────── -->
    <template v-else-if="phase === 'BETTING'">
      <div class="bet-setup">
        <div class="bet-row">
          <label>Ante / Blind</label>
          <div class="chip-buttons">
            <button
              v-for="chip in chipValues"
              :key="chip"
              class="chip-btn"
              :class="{ active: game.ante === chip }"
              @click="setAnte(chip)"
            >${{ chip }}</button>
          </div>
        </div>
        <div class="bet-row">
          <label>Trips Bet</label>
          <div class="chip-buttons">
            <button
              class="chip-btn"
              :class="{ active: game.trips === 0 }"
              @click="setTrips(0)"
            >None</button>
            <button
              v-for="chip in chipValues"
              :key="chip"
              class="chip-btn"
              :class="{ active: game.trips === chip }"
              @click="setTrips(chip)"
            >${{ chip }}</button>
          </div>
        </div>
        <div class="bet-summary">
          <span>Total: <strong>${{ totalCost }}</strong></span>
          <span class="muted">(Ante ${{ game.ante }} + Blind ${{ game.blind }}
            <template v-if="game.trips > 0"> + Trips ${{ game.trips }}</template>)
          </span>
        </div>
        <button
          class="btn btn-primary big"
          :disabled="game.bankroll < totalCost"
          @click="game.deal()"
        >
          🃏 Deal Cards
        </button>
      </div>
    </template>

    <!-- ── PREFLOP ───────────────────────────────────────────────────── -->
    <template v-else-if="phase === 'PREFLOP'">
      <div class="action-group">
        <div class="action-label">Pre-Flop Action</div>
        <div class="action-row">
          <button class="btn btn-check"  @click="game.doPreflop('check')">✋ Check</button>
          <button class="btn btn-bet3"   @click="game.doPreflop('3x')">Bet 3× <small>${{ game.ante * 3 }}</small></button>
          <button class="btn btn-bet4"   @click="game.doPreflop('4x')">🔥 Bet 4× <small>${{ game.ante * 4 }}</small></button>
        </div>
        <div class="hint">Betting once preflop skips straight to showdown</div>
      </div>
    </template>

    <!-- ── FLOP ──────────────────────────────────────────────────────── -->
    <template v-else-if="phase === 'FLOP'">
      <div class="action-group">
        <div class="action-label">Flop Action</div>
        <div class="action-row">
          <button class="btn btn-check" @click="game.doFlop('check')">✋ Check</button>
          <button class="btn btn-bet4"  @click="game.doFlop('2x')">🔥 Bet 2× <small>${{ game.ante * 2 }}</small></button>
        </div>
      </div>
    </template>

    <!-- ── TURN / RIVER ──────────────────────────────────────────────── -->
    <template v-else-if="phase === 'TURN_RIVER'">
      <div class="action-group">
        <div class="action-label">Turn + River — Final Decision</div>
        <div class="action-row">
          <button class="btn btn-fold"  @click="game.doTurnRiver('fold')">🏳 Fold</button>
          <button class="btn btn-bet4"  @click="game.doTurnRiver('1x')">🔥 Bet 1× <small>${{ game.ante }}</small></button>
        </div>
        <div class="hint">You must act — no more free cards</div>
      </div>
    </template>

    <!-- ── SHOWDOWN ──────────────────────────────────────────────────── -->
    <template v-else-if="phase === 'SHOWDOWN'">
      <button class="btn btn-primary big" @click="game.nextHand()">
        ▶ Next Hand
      </button>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const game      = useGameStore()
const phase     = computed(() => game.phase)
const chipValues = [5, 10, 25, 50, 100]
const totalCost  = computed(() => game.ante + game.blind + game.trips)

function setAnte(v) {
  game.ante  = v
  game.blind = v
}
function setTrips(v) {
  game.trips = v
}
</script>

<style scoped>
.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px 0;
}

/* Bet setup */
.bet-setup {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  background: rgba(0,0,0,0.35);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px;
  padding: 16px 20px;
  min-width: 340px;
}

.bet-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.bet-row label {
  color: #a5d6a7;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  width: 90px;
  flex-shrink: 0;
}

.chip-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.chip-btn {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.25);
  color: #fff;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.15s;
}

.chip-btn:hover  { background: rgba(255,255,255,0.2); }
.chip-btn.active { background: #2e7d32; border-color: #66bb6a; }

.bet-summary {
  font-size: 0.85rem;
  color: #e0e0e0;
  display: flex;
  gap: 8px;
  align-items: center;
}

.muted { color: rgba(255,255,255,0.4); font-size: 0.75rem; }

/* Action groups */
.action-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.action-label {
  color: #fff59d;
  font-size: 0.85rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.action-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.hint {
  color: rgba(255,255,255,0.35);
  font-size: 0.72rem;
  font-style: italic;
}

/* Buttons */
.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn:hover { filter: brightness(1.15); transform: translateY(-1px); }
.btn:active { transform: translateY(0); }
.btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

.btn small { font-weight: 400; font-size: 0.78rem; opacity: 0.85; }

.btn-primary { background: #2e7d32; color: #fff; }
.btn-check   { background: #1565c0; color: #fff; }
.btn-bet3    { background: #f57c00; color: #fff; }
.btn-bet4    { background: #2e7d32; color: #fff; }
.btn-fold    { background: #b71c1c; color: #fff; }

.btn.big { font-size: 1rem; padding: 13px 30px; }
</style>
