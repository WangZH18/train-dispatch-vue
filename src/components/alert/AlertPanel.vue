<template>
  <div style="height: 100%; display: flex; flex-direction: column; padding: 16px">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <h3 style="margin: 0">告警日志</h3>
      <el-button size="small" @click="clearAll">清除全部</el-button>
    </div>

    <el-tabs v-model="activeTab" style="flex: 1">
      <el-tab-pane label="全部" name="all">
        <AlertList :alerts="alertStore.alerts" />
      </el-tab-pane>
      <el-tab-pane name="danger">
        <template #label>
          <span style="color: #f56c6c">危险 ({{ alertStore.dangerAlerts.length }})</span>
        </template>
        <AlertList :alerts="alertStore.dangerAlerts" />
      </el-tab-pane>
      <el-tab-pane name="warning">
        <template #label>
          <span style="color: #e6a23c">警告 ({{ alertStore.warningAlerts.length }})</span>
        </template>
        <AlertList :alerts="alertStore.warningAlerts" />
      </el-tab-pane>
      <el-tab-pane name="info">
        <template #label>
          <span style="color: #409eff">信息 ({{ alertStore.infoAlerts.length }})</span>
        </template>
        <AlertList :alerts="alertStore.infoAlerts" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAlertStore } from '@/stores/alert'
import AlertList from './AlertList.vue'

const alertStore = useAlertStore()
const activeTab = ref('all')

function clearAll() {
  alertStore.clearAlerts()
}
</script>
