<template>
  <div style="height:100%; display:flex;">
    <el-aside width="260px" style="padding:12px; border-right:1px solid var(--el-border-color)">
      <el-form label-width="80px" size="small">
        <el-form-item label="显示列车">
          <el-checkbox-group v-model="visibleTrains">
            <el-checkbox v-for="trainId in trainIds" :key="trainId" :label="trainId">{{ trainId }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="small" @click="render" :disabled="!allTrainsFinished">生成运行图</el-button>
          <div v-if="!allTrainsFinished" style="margin-top:8px; font-size:12px; color:#909399">
            等待所有列车到达终点站...
          </div>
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
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useSimStore } from '../stores/sim'

const sim = useSimStore()

const trainIds = computed(() => sim.trains.map(t => t.id))
const visibleTrains = ref<string[]>([])

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

// 站点顺序和对应x坐标（按x递增排列）
const stationOrder = ['A站', 'B站', 'D站', 'C站']

// 按x坐标排序的站点，用于插值
const stationsByX = computed(() => {
  return stationOrder.map((name, idx) => {
    const station = sim.stations.find(s => s.name === name)
    return { name, idx, x: station?.x ?? 0 }
  }).sort((a, b) => a.x - b.x)
})

// 将列车x坐标映射为站点索引（支持小数，用于站间插值）
function xToStationIndex(x: number): number {
  const sorted = stationsByX.value
  if (sorted.length === 0) return 0
  if (x <= sorted[0].x) return sorted[0].idx
  if (x >= sorted[sorted.length - 1].x) return sorted[sorted.length - 1].idx

  for (let i = 0; i < sorted.length - 1; i++) {
    if (x >= sorted[i].x && x <= sorted[i + 1].x) {
      const ratio = (x - sorted[i].x) / (sorted[i + 1].x - sorted[i].x)
      return sorted[i].idx + ratio * (sorted[i + 1].idx - sorted[i].idx)
    }
  }
  return sorted[sorted.length - 1].idx
}

const allTrainsFinished = computed(() => {
  return sim.trains.length > 0 && sim.trains.every(t => t.arrivedAtEnd === true)
})

function render() {
  if (!chart) return

  const series = sim.trains
    .filter(t => visibleTrains.value.includes(t.id) && t.positionHistory && t.positionHistory.length > 0)
    .map(t => {
      const startTime = t.dispatchStartTime || 0
      const data = t.positionHistory!.map(p => {
        const timeMinutes = (p.time - startTime) / 60
        const stationIdx = xToStationIndex(p.x)
        return [timeMinutes, stationIdx]
      })

      return {
        name: t.id,
        type: 'line' as const,
        data: data,
        smooth: false,
        symbol: 'none',
        lineStyle: { width: 2 },
        // 在经过站点处显示圆点标记
        markPoint: {
          symbol: 'circle',
          symbolSize: 8,
          label: { show: false },
          data: (t.stationRecords || [])
            .filter(r => r.stopped)
            .map(r => {
              const timeMinutes = (r.time - startTime) / 60
              const stationIdx = stationOrder.indexOf(r.station)
              return { coord: [timeMinutes, stationIdx] }
            })
        }
      }
    })

  chart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        if (!params || !params.value) return ''
        const timeMin = params.value[0]
        const stationIdx = params.value[1]
        // 找最近的站
        let nearestStation = stationOrder[Math.round(stationIdx)]
        const isAtStation = Math.abs(stationIdx - Math.round(stationIdx)) < 0.05
        if (isAtStation) {
          return `${params.seriesName}<br/>车站: ${nearestStation}<br/>时间: ${timeMin.toFixed(1)}分钟`
        } else {
          // 在站间
          const lowerIdx = Math.floor(stationIdx)
          const upperIdx = Math.ceil(stationIdx)
          return `${params.seriesName}<br/>区间: ${stationOrder[lowerIdx]} → ${stationOrder[upperIdx]}<br/>时间: ${timeMin.toFixed(1)}分钟`
        }
      }
    },
    legend: { data: visibleTrains.value, top: 10 },
    grid: { left: 60, right: 40, top: 50, bottom: 40 },
    xAxis: {
      type: 'value',
      name: '时间（分钟）',
      min: 0,
      splitLine: { show: true }
    },
    yAxis: {
      type: 'value',
      name: '车站',
      min: 0,
      max: stationOrder.length - 1,
      interval: 1,
      axisLabel: {
        formatter: (value: number) => {
          const idx = Math.round(value)
          return stationOrder[idx] || ''
        }
      },
      splitLine: { show: true }
    },
    series: series
  })
}

onMounted(() => {
  chart = echarts.init(chartRef.value!)
  visibleTrains.value = [...trainIds.value]
  window.addEventListener('resize', resize)
})

function resize() {
  chart?.resize()
}

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  chart?.dispose()
})
</script>
