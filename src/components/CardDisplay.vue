<template>
  <div class="card-wrap" :class="{ 'face-down': faceDown, 'card-sm': small }">
    <template v-if="!faceDown && card">
      <div class="card-inner" :class="cardColor">
        <div class="card-corner top-left">
          <div class="rank">{{ d.rank }}</div>
          <div class="suit">{{ d.suit }}</div>
        </div>
        <div class="card-center-suit">{{ d.suit }}</div>
        <div class="card-corner bottom-right">
          <div class="rank">{{ d.rank }}</div>
          <div class="suit">{{ d.suit }}</div>
        </div>
      </div>
    </template>
    <template v-else-if="faceDown">
      <div class="card-back">
        <div class="card-back-pattern"></div>
      </div>
    </template>
    <template v-else>
      <div class="card-empty"></div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  card:     { type: Object,  default: null },
  faceDown: { type: Boolean, default: false },
  small:    { type: Boolean, default: false }
})

const d = computed(() => props.card?.display() ?? { rank: '', suit: '', color: 'black' })
const cardColor = computed(() => d.value.color === 'red' ? 'red-card' : 'black-card')
</script>

<style scoped>
.card-wrap {
  width: 72px;
  height: 100px;
  border-radius: 8px;
  box-shadow: 0 3px 10px rgba(0,0,0,0.5);
  flex-shrink: 0;
  user-select: none;
}

.card-wrap.card-sm {
  width: 52px;
  height: 74px;
}

.card-inner {
  width: 100%;
  height: 100%;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ccc;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Georgia', serif;
}

.card-corner {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
}

.top-left    { top: 4px; left: 6px; }
.bottom-right { bottom: 4px; right: 6px; transform: rotate(180deg); }

.rank {
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1;
}

.card-sm .rank { font-size: 0.85rem; }

.suit {
  font-size: 0.9rem;
  line-height: 1;
}

.card-sm .suit { font-size: 0.7rem; }

.card-center-suit {
  font-size: 2rem;
  line-height: 1;
}

.card-sm .card-center-suit { font-size: 1.4rem; }

.red-card   { color: #d32f2f; }
.black-card { color: #212121; }

/* Face-down card */
.card-back {
  width: 100%;
  height: 100%;
  background: #1565c0;
  border-radius: 8px;
  border: 2px solid #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.card-back-pattern {
  width: calc(100% - 10px);
  height: calc(100% - 10px);
  border: 2px solid rgba(255,255,255,0.4);
  border-radius: 4px;
  background: repeating-linear-gradient(
    45deg,
    rgba(255,255,255,0.05) 0px,
    rgba(255,255,255,0.05) 2px,
    transparent 2px,
    transparent 8px
  );
}

/* Empty slot */
.card-empty {
  width: 100%;
  height: 100%;
  background: rgba(255,255,255,0.08);
  border: 2px dashed rgba(255,255,255,0.2);
  border-radius: 8px;
}
</style>
