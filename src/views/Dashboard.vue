<template>
  <el-container style="height: 100%">
    <el-aside width="220px">
      <el-menu :default-active="active" @select="onSelect">
        <el-menu-item index="/line">线路示意</el-menu-item>
        <el-menu-item index="/timetable">运行图</el-menu-item>
        <el-menu-item index="/dispatch">调度面板</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>列车调度指挥仿真实验平台</el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const router = useRouter()
const active = computed(() => route.path)

function onSelect(index: string) {
  router.push(index)
}
</script>

<style scoped>
.el-header {
  display: flex;
  align-items: center;
  font-weight: 600;
}
</style>