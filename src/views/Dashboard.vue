<template>
  <el-container style="height: 100%">
    <el-header style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--el-border-color)">
      <span style="font-weight: 600; font-size: 18px">列车调度指挥仿真实验平台</span>
      <el-tabs v-model="activeTab" @tab-change="onTabChange" style="flex: 1; margin-left: 40px">
        <el-tab-pane label="线路视图" name="line" />
        <el-tab-pane label="设备控制" name="signal" />
        <el-tab-pane label="列车管理" name="train" />
        <el-tab-pane label="运行图" name="timetable" />
      </el-tabs>
    </el-header>
    <el-main style="padding: 0">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const router = useRouter()
const activeTab = computed(() => route.path.replace('/', '') || 'line')

function onTabChange(name: string) {
  router.push(`/${name}`)
}
</script>