<template>
  <div style="height: 400px; overflow-y: auto">
    <el-empty v-if="alerts.length === 0" description="暂无告警" />
    <div v-else>
      <div
        v-for="alert in alerts"
        :key="alert.id"
        :style="{
          padding: '12px',
          marginBottom: '8px',
          borderLeft: `4px solid ${getLevelColor(alert.level)}`,
          backgroundColor: '#f5f7fa',
          borderRadius: '4px'
        }"
      >
        <div style="display: flex; justify-content: space-between; align-items: center">
          <el-tag :type="getLevelType(alert.level)" size="small">
            {{ getLevelText(alert.level) }}
          </el-tag>
          <span style="font-size: 12px; color: #909399">
            {{ formatTime(alert.timestamp) }}
          </span>
        </div>
        <div style="margin-top: 8px; font-size: 14px">{{ alert.message }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Alert, AlertLevel } from '@/types/railway'

defineProps<{
  alerts: Alert[]
}>()

function getLevelColor(level: AlertLevel) {
  return level === 'danger' ? '#f56c6c' : level === 'warning' ? '#e6a23c' : '#409eff'
}

function getLevelType(level: AlertLevel) {
  return level === 'danger' ? 'danger' : level === 'warning' ? 'warning' : 'info'
}

function getLevelText(level: AlertLevel) {
  return level === 'danger' ? '危险' : level === 'warning' ? '警告' : '信息'
}

function formatTime(date: Date) {
  return new Date(date).toLocaleTimeString('zh-CN')
}
</script>
