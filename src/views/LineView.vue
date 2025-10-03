<template>
  <div style="height: 100%; display:flex; flex-direction:column;">
    <div style="flex:1; display:flex; align-items:center; justify-content:center; padding:12px; background:var(--el-bg-color-page)">
      <div ref="svgWrap" :style="wrapStyle">
        <svg ref="svgEl" :viewBox="viewBox" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%"
             @wheel.prevent="onWheel" @mousedown.prevent="onDown" @click="onSvgClick" @contextmenu.prevent="onCtxMenu">
          <!-- 轨道基线 -->
          <line x1="0" y1="100" x2="1500" y2="100" stroke="#666" stroke-width="4" />
          
          <!-- 站场矩形与股道示意 -->
          <g v-if="layers.stations" v-for="s in sim.stations" :key="s.name">
            <rect :x="s.x - 70" y="70" width="140" height="60" fill="#f8fbff" stroke="#409EFF" stroke-dasharray="4 3" />
            <text v-if="layers.labels" :x="s.x" y="65" text-anchor="middle" font-size="14" fill="#333">{{ s.name }}</text>
            <!-- 股道（三股） -->
            <line :x1="s.x - 60" y1="85" :x2="s.x + 60" y2="85" stroke="#95a5a6" stroke-width="3" />
            <line :x1="s.x - 60" y1="100" :x2="s.x + 60" y2="100" stroke="#95a5a6" stroke-width="3" />
            <line :x1="s.x - 60" y1="115" :x2="s.x + 60" y2="115" stroke="#95a5a6" stroke-width="3" />
          </g>

          <!-- 闭塞分区（占用/空闲） -->
          <g v-if="layers.blocks">
            <rect v-for="b in sim.blocks" :key="b.id" :x="b.x" y="96" :width="b.w" height="8"
                  :fill="b.occupied ? '#F56C6C' : '#67C23A'" :opacity="0.85"
                  :stroke="sim.isSelected({type:'block', id:b.id}) ? '#409EFF' : 'none'"
                  :stroke-width="sim.isSelected({type:'block', id:b.id}) ? 2 : 0"
                  @click.stop="select('block', b.id)"
                  @mousemove="hover(`闭塞 ${b.id}：${b.occupied?'占用':'空闲'}`,$event)" @mouseleave="hover(null)" />
          </g>

          <!-- 临时限速段 -->
          <g v-if="layers.tsr">
            <g v-for="t in sim.tsrSegments" :key="t.id">
              <rect :x="t.x" y="88" :width="t.w" height="24"
                    :fill="t.active ? 'rgba(255,180,0,0.35)' : 'rgba(180,180,180,0.25)'"
                    :stroke="sim.isSelected({type:'tsr', id:t.id})? '#e6a23c' : '#e6a23c'" :stroke-width="sim.isSelected({type:'tsr', id:t.id})?2:1"
                    stroke-dasharray="6 4" @click.stop="select('tsr', t.id)"
                    @mousemove="hover(`临限 ${t.id}：${t.limit} km/h`,$event)" @mouseleave="hover(null)"
                    @mousedown.stop="onTsrDragDown(t, $event)" />
              <text v-if="layers.labels" :x="t.x + t.w/2" y="85" text-anchor="middle" font-size="12" fill="#e6a23c">{{ t.limit }}km/h</text>
              <!-- 选中显示拖拽手柄 -->
              <rect v-if="sim.isSelected({type:'tsr', id:t.id})" :x="t.x - 4" y="96" width="8" height="8" fill="#e6a23c" stroke="#fff" @mousedown.stop="onTsrHandleDown(t,'left',$event)" />
              <rect v-if="sim.isSelected({type:'tsr', id:t.id})" :x="t.x + t.w - 4" y="96" width="8" height="8" fill="#e6a23c" stroke="#fff" @mousedown.stop="onTsrHandleDown(t,'right',$event)" />
            </g>
          </g>

          <!-- 新建TSR预览 -->
          <rect v-if="tsrAdd?.temp" :x="tsrAdd.temp?.x" y="88" :width="tsrAdd.temp?.w" height="24" fill="rgba(255,180,0,0.2)" stroke="#e6a23c" stroke-dasharray="6 4" pointer-events="none" />

          <!-- 信号机 -->
          <g v-if="layers.signals">
            <g v-for="s in sim.signals" :key="s.id" @click.stop="select('signal', s.id); showSignalControl(s, $event)"
               @mouseenter="showSignalControl(s, $event)">
              <circle :cx="s.x" :cy="s.y" r="7" :fill="aspectColor(s.aspect)" stroke="#333" :stroke-width="sim.isSelected({type:'signal', id:s.id})?2:1" />
              <text v-if="layers.labels" :x="s.x" :y="s.y - 12" text-anchor="middle" font-size="10" fill="#333">{{ s.id }}</text>
            </g>
          </g>

          <!-- 信号灯悬浮控制面板 -->
          <g v-if="signalControl.show">
            <rect :x="signalControl.x - 60" :y="signalControl.y - 70" width="120" height="80" rx="6" 
                  fill="rgba(0,0,0,0.8)" stroke="#409EFF" stroke-width="1.5" />
            <text :x="signalControl.x" :y="signalControl.y - 55" text-anchor="middle" font-size="14" fill="#fff">
              {{ signalControl.signal?.id }}
            </text>
            <text :x="signalControl.x" :y="signalControl.y - 40" text-anchor="middle" font-size="12" fill="#ccc">
              点击切换颜色
            </text>
            <!-- 检查前方是否有占用闭塞 -->
              <text v-if="getNextBlockOccupied(signalControl.signal)" :x="signalControl.x" :y="signalControl.y - 25" text-anchor="middle" font-size="10" fill="#ff6b6b">
                前方路段占用
              </text>
            <circle :cx="signalControl.x - 30" :cy="signalControl.y - 10" r="8" fill="#2ecc71" stroke="#fff" stroke-width="1.5" 
                    style="cursor:pointer" pointer-events="all" @click.stop="toggleSignalAspect(signalControl.signal?.id, 'G')" />
            <circle :cx="signalControl.x" :cy="signalControl.y - 10" r="8" fill="#f1c40f" stroke="#fff" stroke-width="1.5" 
                    style="cursor:pointer" pointer-events="all" @click.stop="toggleSignalAspect(signalControl.signal?.id, 'Y')" />
            <circle :cx="signalControl.x + 30" :cy="signalControl.y - 10" r="8" fill="#e74c3c" stroke="#fff" stroke-width="1.5" 
                    style="cursor:pointer" pointer-events="all" @click.stop="toggleSignalAspect(signalControl.signal?.id, 'R')" />
            <!-- 添加关闭按钮 -->
            <circle :cx="signalControl.x + 55" :cy="signalControl.y - 65" r="6" fill="#666" stroke="#fff" stroke-width="1" 
                    style="cursor:pointer" pointer-events="all" @click.stop="hideSignalControl" />
            <line :x1="signalControl.x + 52" :y1="signalControl.y - 68" :x2="signalControl.x + 58" :y2="signalControl.y - 62" 
                  stroke="#fff" stroke-width="1.5" />
            <line :x1="signalControl.x + 52" :y1="signalControl.y - 62" :x2="signalControl.x + 58" :y2="signalControl.y - 68" 
                  stroke="#fff" stroke-width="1.5" />
          </g>

          <!-- 道岔 -->
          <g v-if="layers.switches">
            <g v-for="sw in sim.switches" :key="sw.id" @click.stop="select('switch', sw.id)" @dblclick.stop="onSwitchToggle(sw)"
               @mousemove="hover(`道岔 ${sw.id}：${sw.position==='normal'?'定位':'反位'}`,$event)" @mouseleave="hover(null)">
              <line :x1="sw.x - 12" :y1="100" :x2="sw.x + 12" :y2="100" stroke="#444" stroke-width="3" />
              <line :x1="sw.x" :y1="100" :x2="sw.x + 18" :y2="sw.position==='normal'?92:108" :stroke="sw.position==='normal'?'#409EFF':'#bbb'" stroke-width="3" />
              <line :x1="sw.x" :y1="100" :x2="sw.x + 18" :y2="sw.position==='reverse'?92:108" :stroke="sw.position==='reverse'?'#409EFF':'#bbb'" stroke-width="3" />
              <text v-if="layers.labels" :x="sw.x" y="120" text-anchor="middle" font-size="10" fill="#333">{{ sw.id }}</text>
            </g>
          </g>

          <!-- 道口 -->
          <g v-if="layers.crossings">
            <g v-for="c in sim.crossings" :key="c.id" @click.stop="select('crossing', c.id)"
               @mousemove="hover(`道口 ${c.id}：${c.state==='open'?'开放':'关闭'}`,$event)" @mouseleave="hover(null)">
              <line :x1="c.x - 8" :y1="92" :x2="c.x + 8" :y2="108" :stroke="c.state==='open'?'#2ecc71':'#e74c3c'" stroke-width="3" />
              <line :x1="c.x - 8" :y1="108" :x2="c.x + 8" :y2="92" :stroke="c.state==='open'?'#2ecc71':'#e74c3c'" stroke-width="3" />
              <text v-if="layers.labels" :x="c.x" y="86" text-anchor="middle" font-size="10" fill="#333">{{ c.id }}</text>
            </g>
          </g>

          <!-- 列车 -->
          <g v-if="layers.trains">
            <g v-for="t in sim.trains" :key="t.id" @click.stop="select('train', t.id)"
               @mousemove="hover(`列车 ${t.id}：${t.speed} km/h`,$event)" @mouseleave="hover(null)">
              <filter :id="`glow-${t.id}`">
                <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <rect :x="t.x-14" y="92" width="28" height="16" rx="3"
                    :fill="sim.isSelected({type:'train', id:t.id}) ? '#1f2d3d' : '#303133'"
                    stroke="#fff"
                    :stroke-width="sim.isSelected({type:'train', id:t.id})?2:0"
                    :filter="sim.isSelected({type:'train', id:t.id}) ? `url(#glow-${t.id})` : undefined" />
              <polygon :points="`${t.x+14},100 ${t.x+22},96 ${t.x+22},104`" fill="#409EFF" />
              <text v-if="layers.labels" :x="t.x" y="118" text-anchor="middle" font-size="10" fill="#eaecef">{{ t.id }}</text>
            </g>
          </g>

          <!-- 框选矩形 -->
          <rect v-if="boxSelecting" :x="boxRect.x" :y="boxRect.y" :width="boxRect.w" :height="boxRect.h"
                fill="rgba(64,158,255,0.15)" stroke="#409EFF" stroke-dasharray="4 3" />
          
          <!-- 新增：当前时间线（与视口中心联动） -->
          <g v-if="showTimeLine" pointer-events="none">
            <line :x1="timeLineX" y1="60" :x2="timeLineX" y2="140" stroke="#ffd04b" stroke-width="2" stroke-dasharray="4 4" />
            <rect :x="timeLineX - 36" y="40" width="72" height="18" rx="4" fill="rgba(0,0,0,0.6)" stroke="#ffd04b" stroke-width="1" />
            <text :x="timeLineX" y="53" text-anchor="middle" font-size="12" fill="#ffd04b">{{ sim.simTimeStr }}</text>
          </g>
          </svg>
          
          <!-- 顶部工具条 -->
                <div style="position:absolute; top:8px; left:8px; right:8px; background:rgba(0,0,0,0.45); color:#fff; border:1px solid var(--el-border-color); border-radius:8px; padding:6px 8px; display:flex; gap:8px; align-items:center; flex-wrap:wrap; z-index:2;">
               <span style="opacity:.9;">模式:</span>
               <el-segmented v-model="mode" size="small" :options="[{label:'选择', value:'select'},{label:'框选', value:'box'},{label:'新建TSR', value:'tsr'}]" />
               <el-divider direction="vertical" />
               <el-button size="small" @click="resetView">重置缩放</el-button>
               <el-select v-model="toolbarTrain" placeholder="选择列车" size="small" style="width:140px">
                 <el-option v-for="t in sim.trains" :key="t.id" :label="t.id" :value="t.id" />
               </el-select>
               <el-button size="small" type="primary" @click="centerCurrentTrain">居中列车</el-button>
               <el-divider direction="vertical" />
               <el-button size="small" :disabled="!canUndo" @click="undoView">撤销</el-button>
               <el-button size="small" :disabled="!canRedo" @click="redoView">重做</el-button>
               <el-divider direction="vertical" />
               <el-popover placement="bottom" :width="220" trigger="click">
                 <template #reference>
                   <el-button size="small">图层</el-button>
                 </template>
                 <div style="display:flex; flex-direction:column; gap:6px;">
                   <el-checkbox v-model="layers.stations">站场</el-checkbox>
                   <el-checkbox v-model="layers.blocks">闭塞</el-checkbox>
                   <el-checkbox v-model="layers.signals">信号机</el-checkbox>
                   <el-checkbox v-model="layers.switches">道岔</el-checkbox>
                   <el-checkbox v-model="layers.crossings">道口</el-checkbox>
                   <el-checkbox v-model="layers.trains">列车</el-checkbox>
                   <el-checkbox v-model="layers.tsr">临时限速</el-checkbox>
                   <el-checkbox v-model="layers.labels">标签</el-checkbox>
                   <el-divider style="margin:6px 0" />
                   <el-switch v-model="showLegend" size="small" active-text="显示图例" />
                 </div>
               </el-popover>
               <el-divider direction="vertical" />
               <span style="opacity:.9;">仿真时刻: {{ sim.simTimeStr }}</span>
               <el-switch v-model="showTimeLine" size="small" active-text="当前时间线" style="margin-left:6px;" />
             </div>

        <!-- 迷你地图 -->
        <div style="position:absolute; left:10px; bottom:10px; background:rgba(255,255,255,0.9); border:1px solid var(--el-border-color); border-radius:6px; padding:6px;">
          <svg :width="miniW" :height="miniH" xmlns="http://www.w3.org/2000/svg" style="display:block; cursor:pointer" @click="onMinimapClick">
            <rect x="0" y="0" :width="miniW" :height="miniH" fill="#0b0f14" rx="4" />
            <line x1="0" :y1="miniH/2" :x2="miniW" :y2="miniH/2" stroke="#666" stroke-width="3" />
            <!-- 闭塞简化渲染 -->
            <rect v-for="b in sim.blocks" :key="'m'+b.id" :x="b.x*miniScale" :y="miniH/2-4" :width="b.w*miniScale" height="8" :fill="b.occupied ? '#F56C6C' : '#67C23A'" :opacity="0.8" />
            <!-- 列车 -->
            <rect v-for="t in sim.trains" :key="'mt'+t.id" :x="t.x*miniScale-5" :y="miniH/2-4" width="10" height="8" rx="2" fill="#303133" stroke="#fff" stroke-width="0.5" />
            <!-- 视口矩形 -->
            <rect :x="origin.x*miniScale" y="2" :width="(baseW/scale)*miniScale" :height="miniH-4" fill="rgba(64,158,255,0.12)" stroke="#409EFF" stroke-dasharray="4 3" />
          </svg>
        </div>

        <!-- 右键菜单 -->
        <div v-if="ctx.show" :style="{position:'absolute', left: ctx.x+'px', top: ctx.y+'px', background:'#fff', border:'1px solid var(--el-border-color)', boxShadow:'0 6px 18px rgba(0,0,0,0.15)', borderRadius:'6px', padding:'6px', zIndex:50, width:'160px'}">
          <div style="padding:6px 8px; cursor:pointer;" @click="centerAtContext">居中到此</div>
          <el-divider style="margin:6px 0" />
          <div style="padding:6px 8px; cursor:pointer;" @click="speedDelta(10)">选中列车加速 +10</div>
          <div style="padding:6px 8px; cursor:pointer;" @click="speedDelta(-10)">选中列车减速 -10</div>
          <el-divider style="margin:6px 0" />
          <div style="padding:6px 8px; opacity:.6;">设定进路（占位）</div>
          <div style="padding:6px 8px; opacity:.6;">折返（占位）</div>
        </div>

        <!-- Tooltip / 图例 保持不变 -->
        <div v-if="hovered?.text" :style="{position:'absolute', left: (hovered?.x ?? 0 + 12)+'px', top:(hovered?.y ?? 0 + 12)+'px', background:'#1f2d3d', color:'#fff', padding:'6px 8px', borderRadius:'4px', fontSize:'12px', pointerEvents:'none', boxShadow:'0 2px 8px rgba(0,0,0,0.2)'}">{{ hovered?.text }}</div>

        <!-- 图例 -->
        <div v-if="showLegend" style="position:absolute; right:8px; bottom:8px; background:rgba(255,255,255,0.9); border:1px solid var(--el-border-color); border-radius:6px; padding:8px 10px; font-size:12px; line-height:18px;">
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:4px"><span style="display:inline-block; width:16px; height:6px; background:#67C23A"></span>空闲闭塞</div>
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:4px"><span style="display:inline-block; width:16px; height:6px; background:#F56C6C"></span>占用闭塞</div>
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:4px"><span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#2ecc71"></span>绿</div>
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:4px"><span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#f1c40f"></span>黄</div>
          <div style="display:flex; gap:10px; align-items:center;"><span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#e74c3c"></span>红</div>
        </div>
      </div>
    </div>

    <!-- 底部分区面板 -->
    <div style="border-top:1px solid var(--el-border-color); background:var(--el-bg-color); padding:8px 12px;">
      <el-tabs type="card">
        <el-tab-pane label="列车控制">
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
            <span>快速定位:</span>
            <el-select v-model="locateId" filterable placeholder="选择列车" style="width:180px">
              <el-option v-for="t in sim.trains" :key="t.id" :label="t.id" :value="t.id" />
            </el-select>
            <el-button size="small" type="primary" @click="()=>{ if(locateId) { locateType='train'; goLocate() } }">定位</el-button>
            <el-divider direction="vertical" />
            <span>速度调整(对选中列车):</span>
            <el-button size="small" @click="speedDelta(-10)">-10</el-button>
            <el-button size="small" @click="speedDelta(10)">+10</el-button>
          </div>
          <el-alert type="info" :closable="false" show-icon title="提示：点击列车或在画布右键可快速调速；按住Shift可框选（或在工具条切换到框选模式）。" />
        </el-tab-pane>
        <el-tab-pane label="进路管理">
          <el-empty description="进路设定流程将在后续版本实现（含建立/锁闭/释放、道岔校核）。" />
        </el-tab-pane>
        <el-tab-pane label="限速管理">
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
            <el-switch v-model="tsrAdd.enabled" @change="(v:boolean)=>{ mode = v? 'tsr':'select' }" />
            <span>新建TSR（在画布拖拽） 限速值:</span>
            <el-input-number v-model="tsrAdd.limit" :min="10" :max="400" :step="10" controls-position="right" />
            <el-button size="small" :disabled="!selectedTsr" @click="toggleSelectedTsrActive">{{ findTsr(selectedTsr!)?.active ? '停用选中' : '启用选中' }}</el-button>
          </div>
          <el-table :data="sim.tsrSegments" size="small" style="width:100%">
            <el-table-column prop="id" label="ID" width="120" />
            <el-table-column prop="limit" label="限速(km/h)" width="120" />
            <el-table-column label="范围">
              <template #default="{row}">{{ row.x }} ~ {{ row.x + row.w }}</template>
            </el-table-column>
            <el-table-column prop="active" label="状态" width="100">
              <template #default="{row}">{{ row.active ? '启用' : '停用' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{row}">
                <el-button size="small" text type="danger" @click="sim.removeTsr(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="告警日志">
          <el-empty description="暂无告警" />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { ElMessage } from 'element-plus'
import { useSimStore } from '../stores/sim'

const sim = useSimStore()

// 新增：图层与UI开关（模板依赖）
const layers = reactive({
  stations: true,
  blocks: true,
  tsr: true,
  signals: true,
  switches: true,
  crossings: true,
  trains: true,
  labels: true,
})
// 新增：图例显示开关
const showLegend = ref(true)
// 新增：当前时间线开关（占位）
const showTimeLine = ref(true)

// 新增：信号显示文本与颜色（模板依赖）
function aspectColor(a: 'R'|'Y'|'G') { return a === 'R' ? '#e74c3c' : a === 'Y' ? '#f1c40f' : '#2ecc71' }
function signalText(a: 'R'|'Y'|'G') { return a==='R' ? '红灯' : a==='Y' ? '黄灯' : '绿灯' }

// 模式与工具条
const mode = ref<'select'|'box'|'tsr'>('select')
const toolbarTrain = ref('')
watch(mode, v => { tsrAdd.enabled = v === 'tsr' })

// 包裹样式与边界提示
const edgeHit = ref(false)
const wrapStyle = computed<CSSProperties>(() => ({
  width:'100%', height:'76vh', maxWidth:'1400px', border:'1px solid var(--el-border-color)', position: 'relative' as const, overflow:'hidden', borderRadius:'8px', background:'#0b0f14',
  boxShadow: edgeHit.value ? '0 0 0 2px #F56C6C inset' : 'none'
}))

function flashEdge(){ edgeHit.value = true; window.setTimeout(()=> edgeHit.value = false, 180) }

// 视图参数（原有）
const baseW = 1600, baseH = 200
const scale = ref(1)
const origin = ref({ x: 0, y: 0 })
const isPanning = ref(false)
const last = ref({ x: 0, y: 0 })
const viewBox = ref(`0 0 ${baseW} ${baseH}`)
const svgEl = ref<SVGSVGElement | null>(null)
const svgWrap = ref<HTMLDivElement | null>(null)

// 悬浮提示
const hovered = ref<{ x: number; y: number; text: string } | null>(null)
const hoveredSignalId = ref<string | null>(null)

// 监听鼠标悬浮在信号灯上
function hover(text: string | null, e?: MouseEvent) {
  if (!text) { 
    hovered.value = null;
    // 当鼠标离开时，延迟清除hoveredSignalId，以便UI控件不会立即消失
    setTimeout(() => {
      hoveredSignalId.value = null;
    }, 300);
    return;
  }
  
  const rect = svgWrap.value?.getBoundingClientRect()
  const x = (e?.clientX || 0) - (rect?.left || 0)
  const y = (e?.clientY || 0) - (rect?.top || 0)
  hovered.value = { x, y, text }
  
  // 如果是信号灯，提取ID
  if (text.startsWith('信号 ')) {
    const signalId = text.split('：')[0].replace('信号 ', '')
    hoveredSignalId.value = signalId
  }
}

// 修改信号灯颜色
function changeSignalAspect(signalId: string, aspect: 'R' | 'Y' | 'G') {
  sim.setSignalAspect(signalId, aspect)
  sim.setSignalAuto(signalId, false) // 设置为手动模式
}
function updateViewBox() {
  viewBox.value = `${origin.value.x} ${origin.value.y} ${baseW/scale.value} ${baseH/scale.value}`
}

// 新增：时间线x坐标（固定在视口中心，随缩放/平移联动）
const timeLineX = computed(() => origin.value.x + (baseW / scale.value) / 2)

// 惯性平移参数
const panVel = reactive({ vx: 0, vy: 0 })
const lastMoveTs = ref(0)

function clampOrigin(s = scale.value, fromMotion = false) {
  const maxX = Math.max(0, baseW - baseW / s)
  const maxY = Math.max(0, baseH - baseH / s)
  const beforeX = origin.value.x, beforeY = origin.value.y
  origin.value.x = Math.min(maxX, Math.max(0, origin.value.x))
  origin.value.y = Math.min(maxY, Math.max(0, origin.value.y))
  if (fromMotion && (origin.value.x !== beforeX || origin.value.y !== beforeY)) flashEdge()
}

// 迷你地图尺寸
const miniW = 240
const miniScale = miniW / baseW
const miniH = baseH * miniScale

// 平滑运行动画（包含列车推进与平移惯性）
const rafId = ref<number | null>(null)
let lastTs = 0
function step(ts: number) {
  if (!lastTs) lastTs = ts
  const dt = (ts - lastTs) / 1000
  lastTs = ts
  // 推进全局仿真时钟
  sim.simTimeSec += dt

  // 列车推进 + TSR
  sim.trains.forEach(t => {
    const vKmh = Math.max(0, t.speed || 0)
    let limitKmh = Infinity
    sim.tsrSegments.forEach(seg => {
      if (seg.active && t.x >= seg.x && t.x <= seg.x + seg.w) limitKmh = Math.min(limitKmh, seg.limit)
    })
  
    // 前方最近信号
    const nextSig = [...sim.signals].filter(s => s.x >= t.x).sort((a,b)=>a.x-b.x)[0]
    if (nextSig && nextSig.aspect === 'Y') limitKmh = Math.min(limitKmh, 60)
  
    const v = Math.min(vKmh, limitKmh) * 1000 / 3600
    let nx = t.x + v * dt
  
    // 红灯前停车：预留25px安全距离
    if (nextSig && nextSig.aspect === 'R') {
      const stopX = nextSig.x - 25
      if (t.x <= stopX && nx > stopX) nx = stopX
      if (t.x > stopX) nx = Math.min(nx, t.x) // 已越过则不再前进
    }
  
    t.x = nx
    t.pos = t.x
    // 移除边界重置逻辑，允许列车在更大范围内运行
    // if (t.x > baseW) t.x = 0
    // if (t.x < 0) t.x = 0
  })

  // 闭塞/信号联动
  sim.blocks.forEach(b => { 
    // 检查是否有列车在此闭塞区间内
    b.occupied = sim.trains.some(t => t.x >= b.x && t.x <= b.x + b.w) 
  })
  sim.signals.forEach(s => {
    // 检查信号灯控制的特定路段是否被占用
    let controlledBlock = null
    
    // 根据信号灯ID找到对应控制的路段
    if (s.id === 'S_A1') {
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A1_SW_AD')
    } else if (s.id === 'S_SW_AD') {
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_SW_AD_A2')
    } else if (s.id === 'S_A2') {
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A2_B1')
    } else if (s.id === 'S_B1') {
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B1_B2')
    } else if (s.id === 'S_B2') {
      controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B2_C1')
    } else if (s.id === 'S_C1') {
      // S_C1后面没有定义的路段，不控制任何路段
      controlledBlock = null
    }
    
    // 只在控制路段被占用且信号灯不是红灯时，才将其他颜色改为红灯
    if (controlledBlock && controlledBlock.occupied && s.aspect !== 'R') {
      s.aspect = 'R'
      s.manual = false // 重置为自动模式
      return
    }
    
    // 如果控制路段未被占用且信号灯是手动设置的，保持手动状态
    if (s.manual) return
    
    // 道岔保护信号优先：形如 S_SW_<SWID> 对应 SW_<SWID>
    if (s.id.startsWith('S_SW_')) {
      const swId = s.id.slice(2) // 去掉前缀 'S_'
      const sw = sim.switches.find(x => x.id === swId)
      if (sw) {
        // 只有在控制路段被占用时才设为红灯，否则保持当前状态
        if (controlledBlock && controlledBlock.occupied) {
          s.aspect = 'R'
          s.manual = false
        }
        return
      }
    }
    
    // 对于非手动、非道岔信号灯，如果控制路段空闲则不做任何改变
    // 只有手动操作才能改变信号灯状态
  })

  // 平移惯性
  if (!isPanning.value && (Math.abs(panVel.vx) > 0.01 || Math.abs(panVel.vy) > 0.01)) {
    origin.value.x -= panVel.vx * dt
    origin.value.y -= panVel.vy * dt
    clampOrigin(scale.value, true)
    const decay = Math.exp(-3 * dt)
    panVel.vx *= decay
    panVel.vy *= decay
    if (Math.abs(panVel.vx) < 0.01) panVel.vx = 0
    if (Math.abs(panVel.vy) < 0.01) panVel.vy = 0
    updateViewBox()
  }

  rafId.value = requestAnimationFrame(step)
}

onMounted(() => { rafId.value = requestAnimationFrame(step); recordView() })
onBeforeUnmount(() => { if (rafId.value) cancelAnimationFrame(rafId.value); rafId.value = null })

// 鼠标与缩放
function onWheel(e: WheelEvent) {
  recordView()
  const rect = svgEl.value?.getBoundingClientRect()
  const cx = e.clientX - (rect?.left || 0)
  const cy = e.clientY - (rect?.top || 0)
  const vx = origin.value.x + cx * (baseW / scale.value) / (rect?.width || baseW)
  const vy = origin.value.y + cy * (baseH / scale.value) / (rect?.height || baseH)
  const delta = e.deltaY > 0 ? 1.1 : 0.9
  const newScale = Math.min(6, Math.max(0.4, scale.value * delta))
  origin.value.x = vx - (baseW / newScale) * (cx / (rect?.width || baseW))
  origin.value.y = vy - (baseH / newScale) * (cy / (rect?.height || baseH))
  clampOrigin(newScale)
  scale.value = newScale
  updateViewBox()
}

function toSvgPoint(e: MouseEvent) {
  const rect = svgEl.value?.getBoundingClientRect()
  const x = origin.value.x + (e.clientX - (rect?.left || 0)) * (baseW / scale.value) / (rect?.width || baseW)
  const y = origin.value.y + (e.clientY - (rect?.top || 0)) * (baseH / scale.value) / (rect?.height || baseH)
  return { x, y }
}

function onDown(e: MouseEvent) {
  // 新建TSR模式
  if (tsrAdd.enabled && mode.value === 'tsr' && !e.shiftKey) {
    recordView()
    const p = toSvgPoint(e)
    tsrAdd.startX = p.x
    tsrAdd.temp = { x: p.x, w: 0 }
    const move = (ev: MouseEvent) => {
      const q = toSvgPoint(ev)
      tsrAdd.temp = { x: Math.min(tsrAdd.startX, q.x), w: Math.abs(q.x - tsrAdd.startX) }
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      const r = tsrAdd.temp
      if (r && r.w > 10) {
        const nx = Math.max(0, Math.min(baseW - 10, r.x))
        const nw = Math.min(r.w, baseW - nx)
        sim.addTsr({ id: `TSR_${Date.now()}`, x: nx, w: nw, limit: tsrAdd.limit, active: true })
      }
      tsrAdd.temp = null
      mode.value = 'select'
      tsrAdd.enabled = false
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return
  }

  if (e.shiftKey || mode.value === 'box') {
    boxSelecting.value = true
    const p = toSvgPoint(e)
    boxStart.value = p
    boxRect.x = p.x; boxRect.y = p.y; boxRect.w = 0; boxRect.h = 0
    const move = (ev: MouseEvent) => {
      const q = toSvgPoint(ev)
      boxRect.x = Math.min(boxStart.value.x, q.x)
      boxRect.y = Math.min(boxStart.value.y, q.y)
      boxRect.w = Math.abs(q.x - boxStart.value.x)
      boxRect.h = Math.abs(q.y - boxStart.value.y)
      lastMoveTs.value = performance.now()
      panVel.vx = 0; panVel.vy = 0
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      boxSelecting.value = false
      performBoxSelect()
      if (mode.value === 'box') mode.value = 'select'
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return
  }

  // 平移
  recordView()
  isPanning.value = true
  last.value = { x: e.clientX, y: e.clientY }
  lastMoveTs.value = performance.now()
  const move = (ev: MouseEvent) => {
    if (!isPanning.value) return
    const now = performance.now()
    const dt = Math.max(1, now - lastMoveTs.value) / 1000
    const dxSvg = (ev.clientX - last.value.x) * (1 / scale.value)
    const dySvg = (ev.clientY - last.value.y) * (1 / scale.value)
    origin.value.x -= dxSvg
    origin.value.y -= dySvg
    clampOrigin(scale.value, true)
    panVel.vx = dxSvg / dt
    panVel.vy = dySvg / dt
    last.value = { x: ev.clientX, y: ev.clientY }
    lastMoveTs.value = now
    updateViewBox()
  }
  const up = () => {
    isPanning.value = false
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

// 右键菜单
const ctx = reactive({ show:false, x:0, y:0, svgX:0, svgY:0 })
function onCtxMenu(e: MouseEvent){
  const p = toSvgPoint(e)
  ctx.show = true
  ctx.x = (e as MouseEvent).offsetX
  ctx.y = (e as MouseEvent).offsetY
  ctx.svgX = p.x
  ctx.svgY = p.y
  const hide = () => { ctx.show = false; window.removeEventListener('click', hide) }
  window.addEventListener('click', hide)
}
function centerAtContext(){ centerOn(ctx.svgX, ctx.svgY); ctx.show=false }
function speedDelta(delta:number){
  const selTrainId = sim.selected.find(s=>s.type==='train')?.id
  const t = selTrainId ? sim.trains.find(t=>t.id===selTrainId) : null
  if (t) { t.speed = Math.max(0, (t.speed||0) + delta) }
  ctx.show=false
}

// 顶部工具条操作
function resetView(){ recordView(); scale.value = 1; origin.value = {x:0, y:0}; updateViewBox() }
function centerCurrentTrain(){
  const id = toolbarTrain.value || sim.trains[0]?.id
  if (!id) return
  const t = sim.trains.find(x=>x.id===id)
  if (t) centerOn(t.x, 100)
}

// 视图历史（撤销/重做）
const viewHist: Array<{x:number;y:number;s:number}> = []
const viewFuture: Array<{x:number;y:number;s:number}> = []
function recordView(){ viewHist.push({x:origin.value.x, y:origin.value.y, s:scale.value}); if (viewHist.length>40) viewHist.shift(); viewFuture.length=0 }
const canUndo = computed(()=> viewHist.length>0)
const canRedo = computed(()=> viewFuture.length>0)
function undoView(){ const prev = viewHist.pop(); if (!prev) return; viewFuture.push({x:origin.value.x, y:origin.value.y, s:scale.value}); origin.value.x=prev.x; origin.value.y=prev.y; scale.value=prev.s; updateViewBox() }
function redoView(){ const next = viewFuture.pop(); if (!next) return; viewHist.push({x:origin.value.x, y:origin.value.y, s:scale.value}); origin.value.x=next.x; origin.value.y=next.y; scale.value=next.s; updateViewBox() }

// 迷你地图交互
function onMinimapClick(e: MouseEvent){
  recordView()
  const rect = (e.target as SVGElement).getBoundingClientRect()
  const x = (e.clientX - rect.left) / miniScale
  centerOn(x, 100)
}

// 其他原有逻辑/函数（选择、定位、工具、TSR编辑等）保持不变

// 新增：TSR 新建与拖拽编辑（onDown/模板依赖）
const tsrAdd = reactive<{ enabled: boolean; limit: number; temp: null | { x: number; w: number }; startX: number }>({ enabled: false, limit: 120, temp: null, startX: 0 })
const draggingTsr = ref<{ id: string; mode: 'move'|'left'|'right'; startX: number; origX: number; origW: number } | null>(null)
function onTsrHandleDown(t: any, side: 'left'|'right', e: MouseEvent) {
  const p = toSvgPoint(e)
  draggingTsr.value = { id: t.id, mode: side, startX: p.x, origX: t.x, origW: t.w }
  bindTsrDrag()
}
function onTsrDragDown(t: any, e: MouseEvent) {
  const p = toSvgPoint(e)
  draggingTsr.value = { id: t.id, mode: 'move', startX: p.x, origX: t.x, origW: t.w }
  bindTsrDrag()
}
function bindTsrDrag() {
  const move = (ev: MouseEvent) => {
    const d = draggingTsr.value; if (!d) return
    const mx = toSvgPoint(ev).x
    if (d.mode === 'move') {
      let nx = d.origX + (mx - d.startX)
      nx = Math.max(0, Math.min(baseW - d.origW, nx))
      sim.updateTsr(d.id, { x: nx })
    } else if (d.mode === 'left') {
      let nx = Math.min(d.origX + d.origW - 10, Math.max(0, d.origX + (mx - d.startX)))
      const nw = d.origX + d.origW - nx
      sim.updateTsr(d.id, { x: nx, w: nw })
    } else if (d.mode === 'right') {
      let nw = Math.max(10, d.origW + (mx - d.startX))
      nw = Math.min(nw, baseW - d.origX)
      sim.updateTsr(d.id, { w: nw })
    }
  }
  const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); draggingTsr.value = null }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

// 新增：框选/选择/清空选择（模板依赖）
const boxSelecting = ref(false)
const boxStart = ref({ x: 0, y: 0 })
const boxRect = reactive({ x: 0, y: 0, w: 0, h: 0 })
function performBoxSelect() {
  const inBox = (x: number, y: number) => x >= boxRect.x && x <= boxRect.x + boxRect.w && y >= boxRect.y && y <= boxRect.y + boxRect.h
  sim.clearSelection()
  sim.blocks.forEach(b => { if (inBox(b.x + b.w/2, 100)) sim.toggleSelect({ type:'block', id:b.id }) })
  sim.trains.forEach(t => { if (inBox(t.x, 100)) sim.toggleSelect({ type:'train', id:t.id }) })
  sim.signals.forEach(s => { if (inBox(s.x, s.y)) sim.toggleSelect({ type:'signal', id:s.id }) })
  sim.switches.forEach(sw => { if (inBox(sw.x, 100)) sim.toggleSelect({ type:'switch', id:sw.id }) })
  sim.crossings.forEach(c => { if (inBox(c.x, 100)) sim.toggleSelect({ type:'crossing', id:c.id }) })
  sim.tsrSegments.forEach(t => { if (inBox(t.x + t.w/2, 100)) sim.toggleSelect({ type:'tsr', id:t.id }) })
}
function onSvgClick() { if (!boxSelecting.value && !isPanning.value) sim.clearSelection() }
function select(type: 'block'|'signal'|'switch'|'crossing'|'train'|'tsr', id: string) { sim.toggleSelect({ type, id }) }

// 新增：视口定位方法（被多处调用）
function centerOn(x: number, y: number) {
  const vw = baseW / scale.value
  const vh = baseH / scale.value
  origin.value.x = Math.min(Math.max(0, x - vw/2), baseW - vw)
  origin.value.y = Math.min(Math.max(0, y - vh/2), baseH - vh)
  updateViewBox()
}

// 新增：定位与查找（底部“列车控制”与迷你地图操作依赖）
const locateType = ref<'train'|'block'|'signal'|'switch'|'crossing'|'tsr'>('train')
const locateId = ref('')

function findTrain(id: string) { return sim.trains.find(t => t.id === id) }
function findBlock(id: string) { return sim.blocks.find(b => b.id === id) }
function findSignal(id: string) { return sim.signals.find(s => s.id === id) }
function findSwitch(id: string) { return sim.switches.find(s => s.id === id) }
function findCrossing(id: string) { return sim.crossings.find(c => c.id === id) }
function findTsr(id: string) { return sim.tsrSegments.find(t => t.id === id) }
function goLocate() {
  if (!locateId.value) return
  if (locateType.value === 'train') { const t = findTrain(locateId.value); if (t) centerOn(t.x, 100) }
  else if (locateType.value === 'block') { const b = findBlock(locateId.value); if (b) centerOn(b.x + b.w/2, 100) }
  else if (locateType.value === 'signal') { const s = findSignal(locateId.value); if (s) centerOn(s.x, s.y) }
  else if (locateType.value === 'switch') { const sw = findSwitch(locateId.value); if (sw) centerOn(sw.x, 100) }
  else if (locateType.value === 'crossing') { const c = findCrossing(locateId.value); if (c) centerOn(c.x, 100) }
  else if (locateType.value === 'tsr') { const t = findTsr(locateId.value); if (t) centerOn(t.x + t.w/2, 100) }
}

// 新增：选中TSR启停（底部限速管理依赖）
const selectedTsr = computed(() => sim.selected.find(s => s.type==='tsr')?.id || '')
function toggleSelectedTsrActive() {
  if (!selectedTsr.value) return
  const t = findTsr(selectedTsr.value)
  if (t) sim.updateTsr(t.id, { active: !t.active })
}

// 新增：信号灯悬浮控制面板
const signalControl = reactive({
  show: false,
  x: 0,
  y: 0,
  signal: null as any
})

function showSignalControl(signal: any, e: MouseEvent) {
  signalControl.show = true
  signalControl.x = signal.x
  signalControl.y = signal.y - 30
  signalControl.signal = signal
}

function hideSignalControl() {
  signalControl.show = false
  signalControl.signal = null
}

function getNextBlockOccupied(signal: any) {
  if (!signal) return false
  
  // 根据信号灯ID找到对应控制的路段
  let controlledBlock = null
  if (signal.id === 'S_A1') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A1_SW_AD')
  } else if (signal.id === 'S_SW_AD') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_SW_AD_A2')
  } else if (signal.id === 'S_A2') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_A2_B1')
  } else if (signal.id === 'S_B1') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B1_B2')
  } else if (signal.id === 'S_B2') {
    controlledBlock = sim.blocks.find(b => b.id === 'BLK_S_B2_C1')
  } else if (signal.id === 'S_C1') {
    controlledBlock = null
  }
  
  return controlledBlock && controlledBlock.occupied
}

function toggleSignalAspect(signalId: string | undefined, aspect: 'R' | 'Y' | 'G') {
  if (!signalId) return
  
  const signal = sim.signals.find(s => s.id === signalId)
  if (signal) {
    signal.aspect = aspect
    signal.manual = true
  }
  hideSignalControl()
}

// 暴露必要变量给模板使用（ref/函数在<script setup>自动可用）

// 新增：道岔切换（双击）并同步更新保护信号
function onSwitchToggle(sw: any) {
  const newPos = sw.position === 'normal' ? 'reverse' : 'normal'
  sim.setSwitchPosition(sw.id, newPos)
  const sigId = 'S_' + sw.id
  sim.setSignalAspect(sigId, newPos === 'normal' ? 'G' : 'R')
}

// 信号灯控制面板已在上方定义

// 显示信号灯控制面板函数已在上方定义

// 隐藏信号灯控制面板函数已在上方定义

// 切换信号灯颜色函数已在上方定义
</script>