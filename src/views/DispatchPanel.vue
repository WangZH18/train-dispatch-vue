<template>
  <div style="display:flex; gap:12px; height:100%">
    <el-card style="width:320px" header="调度指令">
      <el-form label-width="90px" size="small" @submit.prevent>
        <el-form-item label="车次">
          <el-select v-model="trainId" placeholder="选择车次">
            <el-option v-for="t in sim.trains" :key="t.id" :label="t.id" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="指令类型">
          <el-select v-model="type" placeholder="选择类型">
            <el-option label="设置进路" value="route" />
            <el-option label="临时限速" value="tsr" />
            <el-option label="调整时刻" value="timetable" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="type==='route'" label="进路">
          <el-input v-model="payload" placeholder="例如 A->B 或 B->C" />
        </el-form-item>
        <el-form-item v-else-if="type==='tsr'" label="限速(km/h)">
          <el-input v-model.number="payload" type="number" placeholder="120" />
        </el-form-item>
        <el-form-item v-else-if="type==='timetable'" label="晚点(分)">
          <el-input v-model.number="payload" type="number" placeholder="5" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="send">下发</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <SignalControl />

    <el-card style="flex:1" header="已下发指令（最近20条）">
      <el-table :data="sim.history" size="small">
        <el-table-column prop="time" label="时间" width="160" />
        <el-table-column prop="trainId" label="车次" width="100" />
        <el-table-column prop="type" label="类型" width="120" />
        <el-table-column prop="payload" label="参数" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useSimStore } from '../stores/sim'
import SignalControl from './SignalControl.vue'

const sim = useSimStore()

const trainId = ref('')
const type = ref<'route'|'tsr'|'timetable'|''>('')
const payload = ref<any>('')

function send() {
  if (!trainId.value || !type.value) return
  sim.sendCommand({ trainId: trainId.value, type: type.value as any, payload: payload.value })
}

function reset() {
  trainId.value = ''
  type.value = ''
  payload.value = ''
}
</script>