<template>
  <div class="signal-control">
    <h3>信号灯控制</h3>
    <div v-for="signal in signals" :key="signal.id" class="signal">
      <span>{{ signal.id }}</span>
      <div 
        class="light" 
        :class="[signal.aspect.toLowerCase(), { 'auto-locked': isSignalAutoLocked(signal) }]" 
        @click="toggleSignal(signal.id)"
      ></div>
      <span v-if="getNextBlockOccupied(signal)" class="blocked-text">前方路段占用</span>
      <span v-if="isSignalAutoLocked(signal)" class="auto-lock-text">自动锁定</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import { useSimStore } from '../stores/sim'

const sim = useSimStore()
const { signals } = storeToRefs(sim)

const toggleSignal = (id: string) => {
  const signal = sim.signals.find(s => s.id === id)
  if (signal) {
    // 检查信号灯是否被自动锁定
    if (isSignalAutoLocked(signal)) {
      ElMessage.warning('信号灯已被自动锁定，无法手动切换')
      return
    }
    
    // 直接循环切换信号灯颜色：红->黄->绿->红
    if (signal.aspect === 'R') signal.aspect = 'Y'
    else if (signal.aspect === 'Y') signal.aspect = 'G'
    else signal.aspect = 'R'
    signal.manual = true
  }
}

const isSignalAutoLocked = (signal: any) => {
  if (!signal) return false
  
  // 检查信号灯是否被自动锁定
  return signal.autoLocked === true
}

const getNextBlockOccupied = (signal: any) => {
  if (!signal) return false
  
  // 根据信号灯ID找到对应控制的路段
  let controlledBlock = null
  if (signal.id === 'S_A1') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A1_SW_AD')
  } else if (signal.id === 'S_SW_AD') {
    // S_SW_AD信号机根据SW_AD道岔位置控制不同的闭塞区间
    const switchAD = sim.switches.find(s => s.id === 'SW_AD');
    if (switchAD && switchAD.position === 'reverse') {
      // 道岔反位时，控制支线闭塞区间BLK_SW_AD_D1
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_SW_AD_D1');
    } else {
      // 道岔定位时，控制主线闭塞区间BLK_SW_AD_A2
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_SW_AD_A2');
    }
  } else if (signal.id === 'S_A2') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A2_B1')
  } else if (signal.id === 'S_B1') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B1_BRANCH')
  } else if (signal.id === 'S_B2') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B2_C1')
  } else if (signal.id === 'S_C1') {
    controlledBlock = null
  } else if (signal.id === 'S_BRANCH_END') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_BRANCH_B2')
  } else if (signal.id === 'S_UP2') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B2_C1')
  }
  
  return controlledBlock && controlledBlock.occupied
}
</script>

<style scoped>
.signal-control {
  padding: 15px;
  border: 1px solid #ccc;
  border-radius: 5px;
  min-width: 180px;
}
.signal {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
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
.light.auto-locked {
  border: 2px solid #ff9800;
  box-shadow: 0 0 5px rgba(255, 152, 0, 0.5);
}
.blocked-text {
  font-size: 12px;
  color: #ff6b6b;
  margin-left: 10px;
  white-space: nowrap;
}
.auto-lock-text {
  font-size: 12px;
  color: #ff9800;
  margin-left: 10px;
  white-space: nowrap;
}
</style>