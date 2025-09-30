<template>
  <div style="height:100%; display:flex;">
    <el-aside width="260px" style="padding:12px; border-right:1px solid var(--el-border-color)">
      <el-form label-width="80px" size="small">
        <el-form-item label="显示站点">
          <el-checkbox-group v-model="visibleStations">
            <el-checkbox v-for="s in stations" :key="s" :label="s">{{ s }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="显示列车">
          <el-checkbox-group v-model="visibleTrains">
            <el-checkbox v-for="t in trains" :key="t" :label="t">{{ t }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="时刻线">
          <el-switch v-model="showNowLine" />
        </el-form-item>
      </el-form>
    </el-aside>
    <div style="flex:1; padding:12px">
      <div ref="chartRef" style="width:100%; height:520px;" />
    </div>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import { onMounted, onBeforeUnmount, ref, watch, computed } from 'vue'
import { useSimStore } from '../stores/sim'

const sim = useSimStore()

const stations = computed(() => sim.stations.map(s => s.name))
const trains = computed(() => sim.trains.map(t => t.id))

const visibleStations = ref<string[]>([])
const visibleTrains = ref<string[]>([])
const showNowLine = ref(true)

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

function render() {
  if (!chart) return
  const xs = (stations.value).filter(s => visibleStations.value.includes(s))
  const filteredSeries = (sim.trains)
    .filter(t => visibleTrains.value.includes(t.id))
    .map((t) => ({
      name: t.id,
      type: 'line',
      data: t.schedule,
      symbol: 'circle',
      smooth: false,
    }))

  const nowMin = sim.simTimeSec / 60
  const nowSeries = showNowLine.value ? [{
    name: '当前时刻',
    type: 'line',
    data: xs.map(() => nowMin),
    symbol: 'none',
    lineStyle: { color: '#F56C6C', type: 'dashed', width: 2 },
    zlevel: 3,
    emphasis: { disabled: true },
    animation: false,
  } as echarts.EChartOption.SeriesLine] : []

  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: visibleTrains.value },
    grid: { left: 60, right: 20, top: 30, bottom: 40 },
    xAxis: {
      type: 'category',
      data: xs,
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
      name: '时间（分钟）',
      min: 0,
      max: 150,
      splitNumber: 6,
    },
    series: [...filteredSeries, ...nowSeries],
  })
}

onMounted(() => {
  chart = echarts.init(chartRef.value!)
  visibleStations.value = [...stations.value]
  visibleTrains.value = [...trains.value]
  render()
  window.addEventListener('resize', resize)
})

function resize() {
  chart?.resize()
}

watch([visibleStations, visibleTrains, () => sim.trains.map(t => t.schedule.join(','))], render, { deep: true })

// 联动全局仿真时钟，随时间推进动态更新“当前时刻线”
watch([() => sim.simTimeSec, showNowLine, stations], render)

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  chart?.dispose()
})
</script>