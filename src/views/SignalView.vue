<template>
  <div style="height: 100%; display: flex; flex-direction: column; padding: 16px; overflow-y: auto">
    <h3 style="margin: 0 0 16px 0">设备控制中心</h3>

    <!-- 信号机控制 -->
    <div style="margin-bottom: 24px">
      <div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center">
        <h4 style="margin: 0">信号机控制</h4>
        <div style="display: flex; gap: 8px">
          <el-button size="small" @click="setAllSignals('G')">全部开放</el-button>
          <el-button size="small" @click="setAllSignals('R')">全部关闭</el-button>
        </div>
      </div>

      <el-table :data="sim.signals" height="300">
        <el-table-column prop="id" label="信号机ID" width="140" />
        <el-table-column label="当前状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getAspectType(row.aspect)" size="small">
              {{ getAspectText(row.aspect) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作">
          <template #default="{ row }">
            <el-button-group size="small">
              <el-button :type="row.aspect === 'G' ? 'success' : ''" @click="setAspect(row, 'G')">绿</el-button>
              <el-button :type="row.aspect === 'Y' ? 'warning' : ''" @click="setAspect(row, 'Y')">黄</el-button>
              <el-button :type="row.aspect === 'R' ? 'danger' : ''" @click="setAspect(row, 'R')">红</el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 道岔控制 -->
    <div style="margin-bottom: 24px">
      <h4 style="margin: 0 0 12px 0">道岔控制</h4>
      <el-alert type="warning" :closable="false" style="margin-bottom: 12px">
        道岔切换条件：相关闭塞区间无列车占用
      </el-alert>

      <el-table :data="sim.switches" height="200">
        <el-table-column prop="id" label="道岔ID" width="140" />
        <el-table-column label="当前位置" width="100">
          <template #default="{ row }">
            <el-tag :type="row.position === 'normal' ? 'success' : 'warning'" size="small">
              {{ row.position === 'normal' ? '定位' : '反位' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="toggleSwitch(row.id)">
              切换到{{ row.position === 'normal' ? '反位' : '定位' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 统计信息 -->
    <div style="display: flex; gap: 16px">
      <el-card style="flex: 1">
        <template #header>信号统计</template>
        <div>绿灯: {{ stats.green }} 个</div>
        <div>黄灯: {{ stats.yellow }} 个</div>
        <div>红灯: {{ stats.red }} 个</div>
      </el-card>
      <el-card style="flex: 1">
        <template #header>道岔统计</template>
        <div>定位: {{ switchStats.normal }} 个</div>
        <div>反位: {{ switchStats.reverse }} 个</div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimStore } from '@/stores/sim'
import type { Signal } from '@/stores/sim'
import { ElNotification } from 'element-plus'

const sim = useSimStore()

const stats = computed(() => ({
  green: sim.signals.filter(s => s.aspect === 'G').length,
  yellow: sim.signals.filter(s => s.aspect === 'Y').length,
  red: sim.signals.filter(s => s.aspect === 'R').length
}))

const switchStats = computed(() => ({
  normal: sim.switches.filter(s => s.position === 'normal').length,
  reverse: sim.switches.filter(s => s.position === 'reverse').length
}))

function getAspectType(aspect: string) {
  return aspect === 'G' ? 'success' : aspect === 'Y' ? 'warning' : 'danger'
}

function getAspectText(aspect: string) {
  return aspect === 'G' ? '绿灯' : aspect === 'Y' ? '黄灯' : '红灯'
}

function setAspect(signal: Signal, aspect: 'R' | 'Y' | 'G') {
  signal.aspect = aspect
  signal.manual = true
}

function setAllSignals(aspect: 'R' | 'Y' | 'G') {
  sim.signals.forEach(s => {
    s.aspect = aspect
    s.manual = true
  })
  const msg = aspect === 'G' ? '已开放所有信号' : '已关闭所有信号'
  ElNotification.success({ title: '信号操作', message: msg })
}

function toggleSwitch(switchId: string) {
  const check = sim.canSwitchPosition(switchId)
  if (!check.canSwitch) {
    ElNotification.error({ title: '道岔操作失败', message: check.reason })
    return
  }

  const success = sim.toggleSwitch(switchId)
  if (success) {
    const sw = sim.switches.find(s => s.id === switchId)
    const pos = sw?.position === 'normal' ? '定位' : '反位'
    ElNotification.success({ title: '道岔操作', message: `${switchId}已切换到${pos}` })
  }
}
</script>
