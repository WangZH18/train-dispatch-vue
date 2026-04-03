<template>
  <div style="height: 100%; display: flex; flex-direction: column; padding: 16px">
    <div style="margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center">
      <h3 style="margin: 0">列车管理</h3>
      <div style="display: flex; gap: 8px">
        <el-button type="primary" size="small" @click="showDialog = true">创建列车</el-button>
        <el-button size="small" type="danger" @click="stopAllTrains">紧急停车</el-button>
      </div>
    </div>

    <el-table :data="sim.trains" style="flex: 1" height="400" @row-click="selectTrain">
      <el-table-column prop="id" label="车次" width="70" />
      <el-table-column label="类型" width="60">
        <template #default="{ row }">
          {{ row.type === 'passenger' ? '客车' : row.type === 'freight' ? '货车' : '动车' }}
        </template>
      </el-table-column>
      <el-table-column label="目标速度" width="85">
        <template #default="{ row }">
          {{ row.targetSpeed || 120 }} km/h
        </template>
      </el-table-column>
      <el-table-column label="实际速度" width="85">
        <template #default="{ row }">
          {{ row.speed }} km/h
        </template>
      </el-table-column>
      <el-table-column label="位置" width="85">
        <template #default="{ row }">
          {{ Math.round(row.pos) }} m
        </template>
      </el-table-column>
      <el-table-column label="轨道" width="60">
        <template #default="{ row }">
          {{ row.track === 'M' ? '主线' : row.track === 'U' ? '上行' : '下行' }}
        </template>
      </el-table-column>
      <el-table-column prop="startStation" label="始发站" width="70" />
      <el-table-column prop="endStation" label="终到站" width="70" />
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button size="small" type="primary" :disabled="row.isDispatched" @click.stop="editTrain(row)">编辑</el-button>
          <el-button size="small" type="danger" @click.stop="deleteTrain(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-card v-if="selectedTrain" style="margin-top: 16px">
      <template #header>{{ selectedTrain.id }} 控制面板</template>
      <div style="display: flex; align-items: center; gap: 12px">
        <span>速度调整:</span>
        <el-input-number v-model="selectedTrain.speed" :min="0" :max="250" :step="10" />
        <span>km/h</span>
      </div>
    </el-card>

    <el-dialog v-model="showDialog" :title="editMode ? '编辑列车' : '创建列车'" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="车次号">
          <el-input v-model="form.id" placeholder="如：G103" />
        </el-form-item>
        <el-form-item label="列车类型">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="客车" value="passenger" />
            <el-option label="货车" value="freight" />
            <el-option label="动车" value="highSpeed" />
          </el-select>
        </el-form-item>
        <el-form-item label="始发站">
          <el-select v-model="form.startStation" style="width: 100%">
            <el-option v-for="s in sim.stations" :key="s.name" :label="s.name" :value="s.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="终点站">
          <el-select v-model="form.endStation" style="width: 100%">
            <el-option v-for="s in sim.stations" :key="s.name" :label="s.name" :value="s.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标速度">
          <el-input-number v-model="form.targetSpeed" :min="0" :max="250" :step="10" />
          <span style="margin-left: 8px">km/h</span>
        </el-form-item>
        <el-form-item label="初站停靠">
          <el-input-number v-model="form.initialStopTime" :min="0" :max="60" :step="1" />
          <span style="margin-left: 8px">秒（0表示立即发车）</span>
        </el-form-item>
        <el-form-item label="所在轨道">
          <el-radio-group v-model="form.track">
            <el-radio label="U">上行</el-radio>
            <el-radio label="M">主线</el-radio>
            <el-radio label="D">下行</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="editMode ? updateTrain() : createTrain()">
          {{ editMode ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useSimStore } from '@/stores/sim'
import type { Train, TrainType } from '@/stores/sim'
import { ElMessage, ElMessageBox } from 'element-plus'

const sim = useSimStore()
const selectedTrain = ref<Train | null>(null)
const showDialog = ref(false)
const editMode = ref(false)
const editingTrainId = ref<string>('')
const form = ref({
  id: '',
  type: 'passenger' as TrainType,
  startStation: 'A站',
  endStation: 'C站',
  targetSpeed: 120,
  track: 'M' as 'U'|'M'|'D',
  initialStopTime: 0
})

function selectTrain(row: Train) {
  selectedTrain.value = row
}

function adjustSpeed(train: Train, delta: number) {
  train.speed = Math.max(0, Math.min(250, train.speed + delta))
}

function editTrain(train: Train) {
  editMode.value = true
  editingTrainId.value = train.id
  form.value = {
    id: train.id,
    type: train.type,
    startStation: train.startStation,
    endStation: train.endStation,
    targetSpeed: train.targetSpeed || 120,
    track: train.track,
    initialStopTime: train.initialStopTime || 0
  }
  showDialog.value = true
}

function updateTrain() {
  const train = sim.trains.find(t => t.id === editingTrainId.value)
  if (!train) {
    ElMessage.error('列车不存在')
    return
  }

  // 如果修改了始发站，更新列车位置
  if (train.startStation !== form.value.startStation) {
    const station = sim.stations.find(s => s.name === form.value.startStation)
    if (station) {
      train.x = station.x
      train.pos = station.x
    }
  }

  train.id = form.value.id
  train.type = form.value.type
  train.startStation = form.value.startStation
  train.endStation = form.value.endStation
  train.targetSpeed = form.value.targetSpeed
  train.track = form.value.track
  train.initialStopTime = form.value.initialStopTime

  ElMessage.success(`列车 ${form.value.id} 更新成功`)
  showDialog.value = false
  editMode.value = false
  form.value = { id: '', type: 'passenger', startStation: 'A站', endStation: 'C站', targetSpeed: 120, track: 'M', initialStopTime: 0 }
}

function stopAllTrains() {
  sim.trains.forEach(t => {
    t.speed = 0
  })
  ElMessage.warning('所有列车已紧急停车')
}

function createTrain() {
  try {
    sim.createTrain(form.value)
    ElMessage.success({
    message: `列车 ${form.value.id} 创建成功`,
    offset: 60,
    customClass: 'message-right'
  })
    showDialog.value = false
    editMode.value = false
    form.value = { id: '', type: 'passenger', startStation: 'A站', endStation: 'C站', targetSpeed: 120, track: 'M', initialStopTime: 0 }
  } catch (error: any) {
    ElMessage.error(error.message)
  }
}

function deleteTrain(id: string) {
  ElMessageBox.confirm(`确定删除列车 ${id}？`, '确认删除', {
    type: 'warning'
  }).then(() => {
    sim.removeTrain(id)
    ElMessage.success('删除成功')
    if (selectedTrain.value?.id === id) {
      selectedTrain.value = null
    }
  }).catch(() => {})
}
</script>

<style>
.message-right {
  right: 20px !important;
  left: auto !important;
}
</style>
