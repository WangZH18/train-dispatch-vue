<template>
  <div class="signal-control">
    <h3>信号灯控制</h3>
    <div v-for="signal in signals" :key="signal.id" class="signal">
      <span>{{ signal.id }}</span>
      <div class="light" :class="signal.aspect.toLowerCase()" @click="toggleSignal(signal.id)"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useSimStore } from '../stores/sim'

const sim = useSimStore()
const { signals } = storeToRefs(sim)

const toggleSignal = (id: string) => {
  const signal = sim.signals.find(s => s.id === id)
  if (signal) {
    // 直接循环切换信号灯颜色：红->黄->绿->红
    if (signal.aspect === 'R') signal.aspect = 'Y'
    else if (signal.aspect === 'Y') signal.aspect = 'G'
    else signal.aspect = 'R'
    signal.manual = true
  }
}
</script>

<style scoped>
.signal-control {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 5px;
}
.signal {
  display: flex;
  align-items: center;
  margin-bottom: 5px;
}
.signal span {
  margin-right: 10px;
}
.light {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  cursor: pointer;
  border: 1px solid #000;
}
.light.g {
  background-color: green;
}
.light.y {
  background-color: yellow;
}
.light.r {
  background-color: red;
}
</style>