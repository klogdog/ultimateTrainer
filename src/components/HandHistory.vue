<template>
  <div class="hand-history">
    <h3 class="hh-title">🃏 Hand History</h3>

    <div v-if="!training.handHistory.length" class="empty">
      No hands played yet. Start playing to see your history!
    </div>

    <div
      v-for="hand in training.handHistory"
      :key="hand.id"
      class="hand-card"
      :class="handClass(hand)"
    >
      <!-- Header row -->
      <div class="hc-header">
        <span class="hc-id">#{{ hand.id }}</span>
        <span class="hc-outcome">{{ outcomeLabel(hand) }}</span>
        <span class="hc-net" :class="hand.result.net >= 0 ? 'pos' : 'neg'">
          {{ hand.result.net >= 0 ? '+' : '' }}${{ hand.result.net }}
        </span>
      </div>

      <!-- Cards row -->
      <div class="hc-cards">
        <div class="hc-section">
          <div class="hc-slabel">You</div>
          <div class="hc-cardlist">
            <span v-for="c in hand.playerCards" :key="c" class="inline-card" :class="cardColorClass(c)">
              {{ formatCard(c) }}
            </span>
          </div>
        </div>
        <div class="hc-section">
          <div class="hc-slabel">Dealer</div>
          <div class="hc-cardlist">
            <span v-for="c in hand.dealerCards" :key="c" class="inline-card" :class="cardColorClass(c)">
              {{ formatCard(c) }}
            </span>
          </div>
        </div>
        <div class="hc-section">
          <div class="hc-slabel">Board</div>
          <div class="hc-cardlist">
            <span v-for="c in hand.communityCards" :key="c" class="inline-card" :class="cardColorClass(c)">
              {{ formatCard(c) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Hand descriptions -->
      <div class="hc-hands">
        <span class="hh-hand">Your hand: <em>{{ hand.result.playerHandDesc }}</em></span>
        <template v-if="!hand.result.folded">
          <span class="hh-divider">vs</span>
          <span class="hh-hand">Dealer: <em>{{ hand.result.dealerHandDesc }}</em></span>
          <span v-if="!hand.result.dealerQualified" class="hh-unq">⚠ Dealer did not qualify</span>
        </template>
      </div>

      <!-- Decisions made in this hand -->
      <div v-if="hand.decisions.length" class="hc-decisions">
        <div
          v-for="d in hand.decisions"
          :key="d.id"
          class="decision-chip"
          :class="d.correct ? 'dec-ok' : 'dec-bad'"
          :title="d.explanation"
        >
          {{ phaseShort(d.phase) }}: {{ d.playerAction }}
          <span v-if="!d.correct" class="dec-gto"> (GTO: {{ d.gtoAction }})</span>
        </div>
      </div>

      <!-- Payout breakdown -->
      <div class="hc-breakdown">
        <span
          v-for="item in hand.result.breakdown.filter(b => b.amount !== 0)"
          :key="item.label"
          class="bd-item"
          :class="item.amount > 0 ? 'pos' : 'neg'"
        >
          {{ item.label }}: {{ item.amount > 0 ? '+' : '' }}${{ item.amount }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useTrainingStore } from '../stores/trainingStore.js'

const training = useTrainingStore()

function handClass(hand) {
  if (hand.result.folded)    return 'hc-fold'
  if (hand.result.tie)       return 'hc-tie'
  if (hand.result.playerWon) return 'hc-win'
  return 'hc-loss'
}

function outcomeLabel(hand) {
  if (hand.result.folded)    return '🏳 Folded'
  if (hand.result.tie)       return '🤝 Push'
  if (hand.result.playerWon) return '🏆 Win'
  return '💀 Loss'
}

function formatCard(str) {
  if (!str) return ''
  const rank = str[0] === 'T' ? '10' : str[0]
  const suit = str[1]
  const suitSymbols = { S: '♠', H: '♥', D: '♦', C: '♣' }
  return rank + (suitSymbols[suit] ?? suit)
}

function cardColorClass(str) {
  if (!str) return ''
  return ['H', 'D'].includes(str[1]) ? 'red' : 'black'
}

function phaseShort(p) {
  if (p === 'PREFLOP')    return 'Pre'
  if (p === 'FLOP')       return 'Flop'
  if (p === 'TURN_RIVER') return 'River'
  return p
}
</script>

<style scoped>
.hand-history {
  padding: 16px;
  color: #fff;
  max-width: 720px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hh-title {
  font-size: 1.2rem;
  font-weight: 800;
  color: #a5d6a7;
  margin: 0 0 4px 0;
}

.empty {
  color: rgba(255,255,255,0.3);
  font-style: italic;
  text-align: center;
  padding: 30px;
}

/* Hand card */
.hand-card {
  background: rgba(0,0,0,0.35);
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-left: 4px solid transparent;
}

.hc-win  { border-color: #4caf50; }
.hc-loss { border-color: #f44336; }
.hc-fold { border-color: #ff9800; }
.hc-tie  { border-color: #42a5f5; }

/* Header */
.hc-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.hc-id      { font-size: 0.72rem; color: rgba(255,255,255,0.35); }
.hc-outcome { font-weight: 700; font-size: 0.9rem; }
.hc-net     { margin-left: auto; font-weight: 700; font-size: 0.95rem; }

.pos { color: #81c784; }
.neg { color: #e57373; }

/* Cards */
.hc-cards {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

.hc-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.hc-slabel {
  font-size: 0.65rem;
  color: rgba(255,255,255,0.4);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.hc-cardlist {
  display: flex;
  gap: 4px;
}

.inline-card {
  background: #fff;
  border-radius: 4px;
  padding: 2px 5px;
  font-size: 0.82rem;
  font-weight: 700;
  font-family: Georgia, serif;
  line-height: 1;
}

.inline-card.red   { color: #d32f2f; }
.inline-card.black { color: #212121; }

/* Hand descriptions */
.hc-hands {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  font-size: 0.78rem;
  color: #bdbdbd;
}

.hh-divider { color: rgba(255,255,255,0.3); }
.hh-unq     { color: #ffcc02; font-size: 0.72rem; }

/* Decisions */
.hc-decisions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.decision-chip {
  font-size: 0.72rem;
  padding: 3px 8px;
  border-radius: 20px;
  font-weight: 600;
}

.dec-ok  { background: rgba(46,125,50,0.4);  border: 1px solid #4caf50; color: #a5d6a7; }
.dec-bad { background: rgba(183,28,28,0.4);  border: 1px solid #f44336; color: #ef9a9a; }
.dec-gto { font-weight: 400; opacity: 0.8; }

/* Breakdown */
.hc-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bd-item {
  font-size: 0.72rem;
  background: rgba(255,255,255,0.06);
  padding: 2px 7px;
  border-radius: 10px;
}

.bd-item.pos { color: #a5d6a7; }
.bd-item.neg { color: #ef9a9a; }
</style>
