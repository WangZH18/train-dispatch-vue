import { defineStore } from 'pinia'
import { useAlertStore } from './alert'

// 信号机检测配置
const SIGNAL_DETECTION_CONFIG: Record<string, { block1: string | null; block2: string | null }> = {
  'S_A1': { block1: 'BLK_S_A1_SW_AD', block2: 'BLK_SW_AD_A2' },
  'S_SW_AD': { block1: 'BLK_SW_AD_A2', block2: 'BLK_S_A2_B1' },
  'S_A2': { block1: 'BLK_S_A2_B1', block2: 'BLK_S_B1_BRANCH' },
  'S_B1': { block1: 'BLK_S_B1_BRANCH', block2: 'BLK_BRANCH_B2' },
  'S_BRANCH_END': { block1: 'BLK_BRANCH_B2', block2: 'BLK_S_B2_C1' },
  'S_B2': { block1: 'BLK_S_B2_C1', block2: null },
  'S_C1': { block1: null, block2: null },
  'S_D1': { block1: 'BLK_FLAT_B1', block2: 'BLK_BRANCH_B2' },
  'S_UP2': { block1: 'BLK_UP2_C1', block2: null }
}

export type TrainType = 'passenger' | 'freight' | 'highSpeed'
export type Station = { name: string; x: number }
export type Block = { id: string; x: number; w: number; occupied: boolean }
export type Train = {
  id: string
  x: number
  y: number
  pos: number
  speed: number
  schedule: number[]
  track: 'U'|'M'|'D'
  targetTrack: 'main'|'branch'|'upper'|'lower_branch'|'upper_branch'
  type: TrainType
  startStation: string
  endStation: string
  targetSpeed: number
  isDispatched: boolean
  initialStopTime?: number
  arrivedAtEnd?: boolean
  waitingTime?: number
  alertFlags?: {
    tooClose?: boolean
    yellowLight?: boolean
    tsrLimit?: boolean
    pathConflict?: boolean
    redLightStop?: boolean
  }
}
export type Cmd = { trainId: string; type: 'route'|'tsr'|'timetable'; payload: any; time: string }
// 新增设备与限速类型
export type Signal = { id: string; x: number; y: number; aspect: 'R'|'Y'|'G'; manual?: boolean; autoLocked?: boolean; locked?: boolean }
export type Switch = { id: string; x: number; y: number; position: 'normal'|'reverse' }
export type Crossing = { id: string; x: number; y: number; state: 'open'|'closed' }
export type TSR = { id: string; x: number; w: number; limit: number; active: boolean }

export const useSimStore = defineStore('sim', {
  state: () => ({
    stations: [
      { name: 'A站', x: 100 },
      { name: 'B站', x: 650 },
      { name: 'C站', x: 1420 },
      { name: 'D站', x: 920 },
    ] as Station[],
    blocks: [
      // 主线轨道段
      { id: 'BLK_A_S_A1', x: 100, w: 140, occupied: false },        // A站(100) 到 S_A1(240)
      { id: 'BLK_S_A1_SW_AD', x: 240, w: 158, occupied: false },    // S_A1(240) 到 S_SW_AD(398)
      { id: 'BLK_SW_AD_A2', x: 404, w: 156, occupied: false },      // S_SW_AD(404) 到 S_A2(560)
      { id: 'BLK_S_A2_B1', x: 560, w: 221, occupied: true },        // S_A2(560) 到 S_B1(781)
      { id: 'BLK_S_B1_BRANCH', x: 781, w: 169, occupied: false },   // S_B1(781) 到 S_BRANCH_END(950)
      { id: 'BLK_BRANCH_B2', x: 950, w: 170, occupied: false },     // S_BRANCH_END(950) 到 S_B2(1120)
      { id: 'BLK_S_B2_C1', x: 1120, w: 320, occupied: false },      // S_B2(1120) 到 S_C1(1440)
      // 支线轨道段 - "\__/"形状连接到主线中部
      { id: 'BLK_SW_AD_D1', x: 404, w: 96, occupied: false },  // 从道岔SW_AD下降段
      { id: 'BLK_D1_FLAT', x: 500, w: 350, occupied: false },   // 支线水平段
      { id: 'BLK_FLAT_B1', x: 850, w: 100, occupied: false },   // 从水平段上升到主线中部
      // SW_AB上方支线轨道段
      { id: 'BLK_SW_AB_UP1', x: 781, w: 119, occupied: false },  // SW_AB上方支线第一段
      { id: 'BLK_UP1_UP2', x: 900, w: 270, occupied: false },   // 上方支线水平段
      { id: 'BLK_UP2_C1', x: 1170, w: 270, occupied: false },    // 上方支线连接到S_C1
    ] as Block[],
    trains: [] as Train[],
    history: [] as Cmd[],
    // 新增：信号机、道岔、道口、临时限速段与选中集合
    signals: [
      { id: 'S_A1', x: 240, y: 90, aspect: 'G' },
      { id: 'S_A2', x: 560, y: 90, aspect: 'G' },
      { id: 'S_B1', x: 780, y: 90, aspect: 'G' },
      { id: 'S_B2', x: 1120, y: 90, aspect: 'G' },
      { id: 'S_C1', x: 1440, y: 90, aspect: 'R', autoLocked: true },
      { id: 'S_SW_AD', x: 398, y: 90, aspect: 'G' },
      { id: 'S_D1', x: 850, y: 140, aspect: 'G' },
      { id: 'S_BRANCH_END', x: 950, y: 90, aspect: 'G' },
      { id: 'S_UP2', x: 1170, y: 60, aspect: 'G' },
    ] as Signal[],
    switches: [
      { id: 'SW_AB', x: 781, y: 100, position: 'normal' },
      { id: 'SW_AD', x: 404, y: 100, position: 'normal' },
    ] as Switch[],
    crossings: [] as Crossing[],
    tsrSegments: [
      { id: 'TSR_BLK3', x: 940, w: 200, limit: 120, active: true },
    ] as TSR[],
    selected: [] as { type: 'block'|'signal'|'switch'|'crossing'|'train'|'tsr'; id: string }[],
    // 新增：全局仿真时钟（秒）
    simTimeSec: 0,
  }),
  getters: {
    simTimeMin: (state) => state.simTimeSec / 60,
    simTimeStr: (state) => {
      const sec = Math.max(0, Math.floor(state.simTimeSec))
      const mm = String(Math.floor(sec / 60)).padStart(2, '0')
      const ss = String(sec % 60).padStart(2, '0')
      return `${mm}:${ss}`
    },
  },
  actions: {
    sendCommand(params: { trainId: string; type: 'route'|'tsr'|'timetable'; payload: any }) {
      const now = new Date().toLocaleString()
      const cmd: Cmd = { ...params, time: now }
      this.history.unshift(cmd)
      if (this.history.length > 20) this.history.pop()

      const t = this.trains.find(tr => tr.id === params.trainId)
      if (params.type === 'tsr') {
        // 支持两种：对象payload表示线路TSR；数值payload表示对列车的限速
        const p = params.payload
        if (p && typeof p === 'object' && 'x' in p && 'w' in p && 'limit' in p) {
          const id = p.id || `TSR_${Date.now()}`
          this.tsrSegments.push({ id, x: Number(p.x), w: Number(p.w), limit: Number(p.limit), active: true })
        } else if (t) {
          const v = Number(p)
          if (!Number.isNaN(v) && v > 0) t.speed = Math.min(t.speed, v)
        }
        return
      }

      if (!t) return
      if (params.type === 'timetable') {
        const d = Number(params.payload) || 0
        t.schedule = t.schedule.map(v => v + d)
      } else if (params.type === 'route') {
        // 示意：切换区间占用（无真实进路校验）
        this.blocks.forEach(b => (b.occupied = Math.random() > 0.5))
        // 简化：根据占用设置相邻信号机
        // 修复未使用变量：移除未使用的 idx 实参
        this.signals.forEach((s) => {
           s.aspect = Math.random() > 0.66 ? 'G' : (Math.random() > 0.5 ? 'Y' : 'R')
         })
      }
    },
    // 选中集合操作
    toggleSelect(item: { type: 'block'|'signal'|'switch'|'crossing'|'train'|'tsr'; id: string }) {
      const i = this.selected.findIndex(it => it.type === item.type && it.id === item.id)
      if (i >= 0) this.selected.splice(i, 1)
      else this.selected.push(item)
    },
    clearSelection() {
      this.selected = []
    },
    isSelected(item: { type: 'block'|'signal'|'switch'|'crossing'|'train'|'tsr'; id: string }) {
      return this.selected.some(it => it.type === item.type && it.id === item.id)
    },
    setSignalAspect(id: string, aspect: 'R'|'Y'|'G', manual: boolean = true) {
      const s = this.signals.find(v => v.id === id)
      if (s) {
        s.aspect = aspect
        // 手动操作时：先解除locked，然后根据颜色设置manual
        if (manual) {
          s.locked = false
          // 设置为红灯/黄灯 → 进入手动模式；设置为绿灯 → 退出手动模式
          s.manual = (aspect === 'R' || aspect === 'Y')
        }
      }
    },
    setSignalAuto(id: string) {
      const s = this.signals.find(v => v.id === id)
      if (s) s.manual = false
    },
    toggleSignalAspect(id: string) {
      const s = this.signals.find(v => v.id === id)
      if (!s) return
      if (s.aspect === 'G') s.aspect = 'Y'
      else if (s.aspect === 'Y') s.aspect = 'R'
      else s.aspect = 'G'
      // 解除locked，根据切换后的颜色设置manual
      s.locked = false
      s.manual = (s.aspect === 'R' || s.aspect === 'Y')
    },
    setSwitchPosition(id: string, position: 'normal'|'reverse') {
      const sw = this.switches.find(v => v.id === id)
      if (sw) sw.position = position
    },
    addTsr(tsr: TSR) {
      this.tsrSegments.push(tsr)
    },
    removeTsr(id: string) {
      const i = this.tsrSegments.findIndex(v => v.id === id)
      if (i >= 0) this.tsrSegments.splice(i, 1)
    },
    // 新增：更新TSR（部分字段）
    updateTsr(id: string, patch: Partial<TSR>) {
      const t = this.tsrSegments.find(v => v.id === id)
      if (!t) return
      if (typeof patch.x === 'number') t.x = patch.x
      if (typeof patch.w === 'number') t.w = Math.max(1, patch.w)
      if (typeof patch.limit === 'number') t.limit = patch.limit
      if (typeof patch.active === 'boolean') t.active = patch.active
    },
    createTrain(params: {
      id: string
      type: TrainType
      startStation: string
      endStation: string
      targetSpeed: number
      track: 'U'|'M'|'D'
      initialStopTime?: number
    }) {
      if (!params.id || !params.id.trim()) {
        throw new Error('车次号不能为空')
      }
      if (this.trains.find(t => t.id === params.id)) {
        throw new Error(`车次 ${params.id} 已存在`)
      }
      const station = this.stations.find(s => s.name === params.startStation)
      if (!station) {
        throw new Error(`站点 ${params.startStation} 不存在`)
      }
      if (!this.stations.find(s => s.name === params.endStation)) {
        throw new Error(`终点站 ${params.endStation} 不存在`)
      }

      const train: Train = {
        id: params.id,
        x: station.x,
        y: params.track === 'U' ? 60 : params.track === 'M' ? 90 : 140,
        pos: station.x,
        speed: 0,
        schedule: [0],
        track: params.track,
        targetTrack: 'main',
        type: params.type,
        startStation: params.startStation,
        endStation: params.endStation,
        targetSpeed: params.targetSpeed,
        isDispatched: false,
        initialStopTime: params.initialStopTime || 0
      }
      this.trains.push(train)

      // 标记列车所在闭塞区间为占用
      const occupiedBlock = this.blocks.find(b =>
        train.x >= b.x && train.x <= b.x + b.w && Math.abs(train.y - 100) < 50
      )
      if (occupiedBlock) {
        occupiedBlock.occupied = true
      }

      // 根据始发站锁定对应信号机为红灯
      const stationSignalMap: Record<string, string> = {
        'A站': 'S_A1',
        'B站': 'S_B1',
        'D站': 'S_BRANCH_END'
      }
      const signalId = stationSignalMap[params.startStation]
      if (signalId) {
        const signalIndex = this.signals.findIndex(s => s.id === signalId)
        if (signalIndex >= 0) {
          const signal = this.signals[signalIndex]
          // 使用$patch方法修改state
          this.$patch((state) => {
            state.signals[signalIndex] = {
              ...signal,
              aspect: 'R',
              locked: true
            }
          })
        }
      }
    },
    startDispatch() {
      const alertStore = useAlertStore()
      this.trains.forEach(train => {
        if (!train.isDispatched) {
          train.isDispatched = true

          if (train.initialStopTime && train.initialStopTime > 0) {
            // 有初站停靠时间，先停靠
            train.speed = 0
            train.waitingTime = train.initialStopTime
            alertStore.addAlert('initial_stop', 'info', `列车${train.id}始发停靠`)

            // 停靠时间结束后开始运行
            setTimeout(() => {
              const t = this.trains.find(tr => tr.id === train.id)
              if (t) {
                t.speed = t.targetSpeed
                t.waitingTime = 0
              }
            }, train.initialStopTime * 1000)
          } else {
            // 无停靠时间，立即运行
            train.speed = train.targetSpeed
          }
        }
      })
    },
    removeTrain(id: string) {
      const idx = this.trains.findIndex(t => t.id === id)
      if (idx >= 0) this.trains.splice(idx, 1)
    },
    getSystemSnapshot() {
      return {
        timestamp: new Date().toISOString(),
        simTime: this.simTimeSec,
        trains: this.trains.map(t => ({
          id: t.id,
          type: t.type,
          position: Math.round(t.pos),
          speed: t.speed,
          track: t.track === 'U' ? '上行' : t.track === 'M' ? '主线' : '下行',
          startStation: t.startStation,
          endStation: t.endStation,
          targetSpeed: t.targetSpeed,
          isDispatched: t.isDispatched
        })),
        signals: this.signals.map(s => ({
          id: s.id,
          aspect: s.aspect === 'G' ? '绿灯' : s.aspect === 'Y' ? '黄灯' : '红灯',
          manual: s.manual || false
        })),
        blocks: this.blocks.map(b => ({
          id: b.id,
          occupied: b.occupied
        })),
        switches: this.switches.map(sw => ({
          id: sw.id,
          position: sw.position === 'normal' ? '定位' : '反位'
        })),
        statistics: {
          totalTrains: this.trains.length,
          occupiedBlocks: this.blocks.filter(b => b.occupied).length,
          totalBlocks: this.blocks.length,
          redSignals: this.signals.filter(s => s.aspect === 'R').length,
          averageSpeed: this.trains.length > 0
            ? Math.round(this.trains.reduce((sum, t) => sum + t.speed, 0) / this.trains.length)
            : 0
        }
      }
    },
    updateTrains() {
      this.trains.forEach(train => {
        // 只有已调度的列车才执行逻辑
        if (!train.isDispatched) return

        // 检查列车是否到达终点站
        const endStation = this.stations.find(s => s.name === train.endStation)
        if (endStation && train.speed > 0 && !train.arrivedAtEnd) {
          // C站特殊处理：停在S_C1信号机前
          if (train.endStation === 'C站') {
            const sC1 = this.signals.find(s => s.id === 'S_C1')
            if (sC1 && train.x >= sC1.x - 30 && train.x <= sC1.x) {
              train.speed = 0
              train.arrivedAtEnd = true
              train.waitingTime = 0
              import('element-plus').then(({ ElMessage }) => {
                ElMessage.success(`列车 ${train.id} 已到达终点站 ${train.endStation}`)
              })
            }
          }
          // D站特殊处理：停在S_BRANCH_END信号机前
          else if (train.endStation === 'D站') {
            const sBranchEnd = this.signals.find(s => s.id === 'S_BRANCH_END')
            if (sBranchEnd && train.x >= sBranchEnd.x - 50 && train.x <= sBranchEnd.x - 20) {
              train.speed = 0
              train.arrivedAtEnd = true
              import('element-plus').then(({ ElMessage }) => {
                ElMessage.success(`列车 ${train.id} 已到达终点站 ${train.endStation}`)
              })
            }
          }
          // 其他站点：停在站台位置
          else if (Math.abs(train.x - endStation.x) <= 50) {
            train.speed = 0
            train.arrivedAtEnd = true
            train.waitingTime = 0
            import('element-plus').then(({ ElMessage }) => {
              ElMessage.success(`列车 ${train.id} 已到达终点站 ${train.endStation}`)
            })
          }
        }

        // C站调车让行逻辑
        if (train.endStation === 'C站' && train.arrivedAtEnd && train.waitingTime !== undefined) {
          train.waitingTime += 0.1 // 每次增加0.1秒（100ms间隔）

          // 检查是否还有其他列车正在前往C站（已发车、未到达、在C站之前）
          const otherTrainsToC = this.trains.some(t => {
            if (t.id === train.id) return false // 排除自己
            if (t.endStation !== 'C站') return false // 终点不是C站
            if (t.arrivedAtEnd) return false // 已经到达
            if (!t.isDispatched) return false // 未发车
            // 确保列车在C站之前（x坐标小于C站）
            const cStation = this.stations.find(s => s.name === 'C站')
            if (cStation && t.x >= cStation.x - 50) return false // 已经到达或超过C站
            return true
          })

          // 只有当还有其他列车需要进入C站时才调车让行
          if (otherTrainsToC && train.waitingTime >= 3) {
            // 停靠3秒后，开启S_C1信号机并解锁
            const sC1 = this.signals.find(s => s.id === 'S_C1')
            if (sC1) {
              sC1.aspect = 'G'
              sC1.autoLocked = false // 解锁以允许变绿
            }

            // 列车以70km/h离开
            train.speed = 70
            train.waitingTime = undefined // 清除等待时间
          }
        }

        // 调车让行后自动停车：列车离开C站150像素后停车
        if (train.endStation === 'C站' && !train.arrivedAtEnd && train.speed > 0) {
          const sC1 = this.signals.find(s => s.id === 'S_C1')
          if (sC1 && train.x > sC1.x + 150) {
            train.speed = 0
            train.arrivedAtEnd = true
          }
        }

        // 检测列车是否经过S_C1信号机（恢复红灯并重新锁定）
        const sC1 = this.signals.find(s => s.id === 'S_C1')
        if (sC1 && sC1.aspect === 'G' && train.speed > 0 && train.x > sC1.x + 20 && train.x < sC1.x + 100 && Math.abs(train.y - sC1.y) < 20) {
          sC1.aspect = 'R' // 列车经过后立即恢复红灯
          sC1.autoLocked = true // 重新锁定为红灯
          // 重置列车的到站状态，允许下次到达时重新触发调车让行
          if (train.arrivedAtEnd) {
            train.arrivedAtEnd = false
          }
        }

        // 根据道岔位置和列车位置确定下一个信号灯
        let nextSignalOld = null;
        
        // 特殊处理道岔SW_AD附近的列车
        const switchAD = this.switches.find(sw => sw.id === 'SW_AD');
        const switchAB = this.switches.find(sw => sw.id === 'SW_AB');
        
        if (switchAD && Math.abs(train.x - switchAD.x) < 20) {
          // 列车接近道岔SW_AD时，使用y轴匹配逻辑选择信号机
          nextSignalOld = this.signals
            .filter(s => {
              // 首先确保信号灯在列车前方
              if (s.x <= train.x) return false;
              
              // 使用y轴匹配逻辑：信号机只检测与自己相同y轴的列车
              const signalY = s.y;
              const trainY = train.y;
              const yTolerance = 15; // y轴容差范围
              
              // 检查列车y轴是否在信号机的有效范围内
              return Math.abs(trainY - signalY) <= yTolerance;
            })
            .sort((a, b) => a.x - b.x)[0];
        } else if (switchAB && Math.abs(train.x - switchAB.x) < 20) {
          // 列车接近道岔SW_AB时的特殊处理
          // 由于S_B1信号机(x=780)与SW_AB道岔(x=781)几乎重合，需要特殊处理
          
          // 首先检查是否有S_B1信号机需要处理
          const sB1Signal = this.signals.find(s => s.id === 'S_B1');
          if (sB1Signal && sB1Signal.x > train.x && Math.abs(train.x - sB1Signal.x) < 5) {
            // 列车非常接近S_B1信号机，但需要检查Y轴匹配
            const trainY = train.y;
            const signalY = sB1Signal.y;
            
            // 使用统一的轨道类型判断函数
            const getTrackType = (y: number) => {
              if (y <= 70) return 'upper_branch';      // 上支路 (y=60及附近)
              if (y >= 80 && y <= 100) return 'main';  // 主线 (y=90及附近)
              if (y >= 130) return 'lower_branch';     // 下支路 (y=140及附近)
              return 'transition';                     // 过渡区域
            };
            
            const trainTrackType = getTrackType(trainY);
            const signalTrackType = getTrackType(signalY);
            
            // 只有相同轨道类型才受控制
            if (trainTrackType === signalTrackType) {
              nextSignalOld = sB1Signal;
            } else {
              nextSignalOld = null; // 不同轨道类型的列车不受此信号机控制
            }
          } else {
            // 使用y轴匹配逻辑选择其他信号机
            nextSignalOld = this.signals
              .filter(s => {
                // 排除S_B1，避免重复处理
                if (s.id === 'S_B1') return false;
                // 首先确保信号灯在列车前方
                if (s.x <= train.x) return false;
                
                // 改进的y轴匹配逻辑：支持上下两个支路的双向匹配
                const signalY = s.y;
                const trainY = train.y;
                
                // 定义Y轴范围和对应的信号机类型
                const getTrackType = (y: number) => {
                  if (y <= 70) return 'upper_branch';      // 上支路 (y=60及附近)
                  if (y >= 80 && y <= 100) return 'main';  // 主线 (y=90及附近)
                  if (y >= 130) return 'lower_branch';     // 下支路 (y=140及附近)
                  return 'transition';                     // 过渡区域
                };
                
                const trainTrackType = getTrackType(trainY);
                const signalTrackType = getTrackType(signalY);
                
                // 只有相同轨道类型的信号机才能控制列车
                return trainTrackType === signalTrackType;
              })
              .sort((a, b) => a.x - b.x)[0];
          }
        } else {
          // 不在道岔附近时，使用改进的y轴匹配逻辑
          // 信号机只对相同y轴（或允许的y轴范围）的列车有效
          nextSignalOld = this.signals
            .filter(s => {
              // 首先确保信号灯在列车前方
              if (s.x <= train.x) return false;
              
              // 改进的y轴匹配逻辑：支持上下两个支路的双向匹配
              const signalY = s.y;
              const trainY = train.y;
              
              // 定义Y轴范围和对应的信号机类型
              const getTrackType = (y: number) => {
                if (y <= 70) return 'upper_branch';      // 上支路 (y=60及附近)
                if (y >= 80 && y <= 100) return 'main';  // 主线 (y=90及附近)
                if (y >= 130) return 'lower_branch';     // 下支路 (y=140及附近)
                return 'transition';                     // 过渡区域
              };
              
              const trainTrackType = getTrackType(trainY);
              const signalTrackType = getTrackType(signalY);
              
              // 只有相同轨道类型的信号机才能控制列车
              return trainTrackType === signalTrackType;
            })
            .sort((a, b) => a.x - b.x)[0];
        }

        // 如果列车已到达终点站（除了C站调车让行），完全忽略信号机控制
        const isAtFinalStation = train.arrivedAtEnd && !(train.endStation === 'C站' && train.waitingTime !== undefined && train.waitingTime >= 3)

        // 如果列车正在初站停靠，忽略信号机控制
        const isInitialStop = train.waitingTime !== undefined && train.waitingTime > 0 && train.speed === 0 && !train.arrivedAtEnd

        if (nextSignalOld && !isAtFinalStation && !isInitialStop) {
          const distanceToSignal = nextSignalOld.x - train.x;
          
          if (nextSignalOld.aspect === 'R') {
            // 红灯：如果距离小于15米，完全停止；否则逐渐减速
            if (distanceToSignal < 15) {
              train.speed = 0;
              // 添加红灯停车告警
              if (!train.alertFlags) train.alertFlags = {}
              if (!train.alertFlags.redLightStop && !train.arrivedAtEnd) {
                const alertStore = useAlertStore()
                alertStore.addAlert('signal', 'warning',
                  `列车 ${train.id} 因前方信号机 ${nextSignalOld.id} 红灯停车`,
                  train.id)
                train.alertFlags.redLightStop = true
              }
            } else if (distanceToSignal <= 150) {
              // 距离较近，开始减速 - 使用更合理的减速曲线
              // 在150米距离开始减速，使用平方根函数实现平滑减速
              const normalizedDistance = Math.max(0, distanceToSignal - 10) / 140; // 归一化到0-1
              const targetSpeed = Math.max(30, Math.sqrt(normalizedDistance) * 120); // 最低30km/h，最高120km/h
              train.speed = Math.min(train.speed, targetSpeed);
            }
          } else if (nextSignalOld.aspect === 'Y') {
            // 黄灯：限速80km/h，允许通过
            const yellowLimit = 80
            const trainTarget = train.targetSpeed || 120

            // 确定目标速度：取列车目标速度和黄灯限速的较小值
            const targetSpeed = Math.min(trainTarget, yellowLimit)

            // 如果列车速度低于目标速度，加速
            if (train.speed < targetSpeed) {
              train.speed = Math.min(targetSpeed, train.speed + 15)
            }
            // 如果列车速度高于黄灯限速，减速到限速
            else if (train.speed > yellowLimit) {
              train.speed = Math.max(yellowLimit, train.speed - 20)
            }
          } else {
            // 绿灯：正常行驶，恢复到目标速度
            const targetSpeed = train.targetSpeed || 120
            if (train.speed < targetSpeed) {
              train.speed = Math.min(targetSpeed, train.speed + 15)
            }
            // 绿灯时重置红灯停车标志
            if (train.alertFlags) {
              train.alertFlags.redLightStop = false
            }
          }
        }
        
        // 更新列车位置和高度
        if (train.speed > 0) {
          train.x += train.speed / 3.6 / 10; // 100ms间隔

          // 更新列车y坐标（高度）
          // 处理SW_AD道岔
          if (switchAD) {
            // 提前检测列车是否接近SW_AD道岔（在道岔前30像素开始检测）
            const isApproachingSwitchAD = train.x >= switchAD.x - 30 && train.x < switchAD.x + 20;

            if (isApproachingSwitchAD && train.targetTrack !== 'branch' && train.targetTrack !== 'lower_branch') {
              // 列车接近SW_AD道岔，根据道岔位置决定路径
              if (switchAD.position === 'reverse') {
                // 设置列车目标为支线
                train.targetTrack = 'branch';
              } else {
                // 设置列车目标为主线
                train.targetTrack = 'main';
              }
            }
            
            // 根据列车的目标轨道更新位置
            if (train.targetTrack === 'branch' || train.targetTrack === 'lower_branch') {
              // 列车已选择支线路径，按照"\__/"形状的三段区间计算高度
              const transitionStart = switchAD.x - 65; // 在道岔前65像素开始过渡

              if (train.x < transitionStart) {
                // 道岔前：保持主线高度
                train.y = 90;
              } else if (train.x < 500) {
                // 过渡+下降段 (354-500)：从y=90下降到y=140
                const progress = (train.x - transitionStart) / (500 - transitionStart);
                train.y = 90 + progress * 50; // 从90下降到140
              } else if (train.x < 850) {
                // BLK_D1_FLAT 水平段 (500-850)：保持y=140
                train.y = 140;
              } else if (train.x < 950) {
                // BLK_FLAT_B1 上升段 (850-950)：从y=140上升到y=90
                const progress = (train.x - 850) / (950 - 850);
                train.y = 140 - progress * 50; // 从140上升到90
              } else {
                // 到达x>=950，完成上升，回到主线高度并重置目标轨道
                train.y = 90;
                train.targetTrack = 'main';
              }
            }
          }
          
          // 处理SW_AB道岔 - 基于信号机控制的自然道岔切换
          if (switchAB) {
            // 检查列车是否正在通过SW_AB道岔区域
            const isNearSwitchAB = Math.abs(train.x - switchAB.x) < 10; // 缩小检测范围到10像素
            
            if (isNearSwitchAB) {
              // 列车正在通过SW_AB道岔，根据列车当前轨道类型和道岔位置决定路径
              const currentTrackType = this.getTrackType(train.y);
              
              if (currentTrackType === 'lower_branch') {
                // 下方支路列车：无论道岔位置如何，都继续沿下方支路行驶
                train.targetTrack = 'lower_branch';
              } else if (currentTrackType === 'main') {
                // 主线列车：根据道岔位置决定路径
                if (switchAB.position === 'reverse') {
                  // 道岔反位：主线列车进入上方支线
                  train.targetTrack = 'upper';
                } else {
                  // 道岔定位：主线列车继续主线
                  train.targetTrack = 'main';
                }
              } else if (currentTrackType === 'upper_branch') {
                // 上方支路列车：继续沿上方支路行驶
                train.targetTrack = 'upper';
              }
            }
            
            // 根据目标轨道更新列车位置 - 使用更平滑的过渡
            if (train.targetTrack === 'upper' && train.x >= switchAB.x) {
              // 上方支线逻辑：从主线自然过渡到上方支线
              const distanceFromSwitch = train.x - switchAB.x;
              
              if (distanceFromSwitch <= 80) {
                // 延长过渡段 (0-80米)：更平滑地偏离主线
                const progress = distanceFromSwitch / 80;
                // 使用更平滑的三次贝塞尔曲线
                const smoothProgress = progress * progress * (3 - 2 * progress);
                const yOffset = smoothProgress * 30; // 最大偏移30像素
                train.y = 90 - yOffset; // 从主线高度90逐渐上升到60
              } else if (train.x >= 900 && train.x <= 1170) {
                // BLK_UP1_UP2水平段：保持支路高度
                train.y = 60;
              } else if (train.x > 1170 && train.x <= 1440) {
                // BLK_UP2_C1下降段：从支路高度60逐渐下降到主线高度90
                const progress = (train.x - 1170) / (1440 - 1170); // 0到1的进度
                const smoothProgress = progress * progress * (3 - 2 * progress); // 平滑过渡
                train.y = 60 + smoothProgress * 30; // 从60逐渐下降到90
              } else if (train.x > 1440) {
                // 超过S_C1后：回到主线高度
                train.y = 90;
              } else {
                // 其他情况：保持支路高度
                train.y = 60;
              }
            } else if (train.targetTrack === 'lower_branch') {
              // 下方支路逻辑：保持下方支路轨道（但不干扰正在上升的列车）
              // 只有在水平段才强制保持y=140
              if (train.x < 850 || train.x >= 950) {
                if (Math.abs(train.y - 140) > 2) {
                  const diff = 140 - train.y;
                  train.y += Math.sign(diff) * Math.min(Math.abs(diff), 1);
                } else {
                  train.y = 140;
                }
              }
              // 在850-950上升段不做任何处理，让SW_AD逻辑控制
            } else if (train.targetTrack === 'main' || train.targetTrack === undefined) {
              // 列车在主线上，保持主线高度
              if (Math.abs(train.y - 90) > 2) { // 缩小容差范围
                // 如果列车不在主线高度，逐渐回到主线
                const diff = 90 - train.y;
                train.y += Math.sign(diff) * Math.min(Math.abs(diff), 1); // 每次最多调整1像素
              } else {
                train.y = 90;
              }
            }
          }
        }
      })

      // 检测列车通过信号机，自动解除手动模式
      this.signals.forEach(signal => {
        if (!signal.manual) return

        // 检查是否有列车刚刚通过该信号机
        const hasPassed = this.trains.some(train => {
          if (!train.isDispatched) return false
          // 列车在信号机右侧10-50像素范围内，且y坐标接近（±20像素）
          return train.x > signal.x + 10 &&
                 train.x < signal.x + 50 &&
                 Math.abs(train.y - signal.y) < 20
        })

        if (hasPassed) {
          signal.manual = false
        }
      })

      // 自动信号灯锁定逻辑
      this.updateSignalAspects();

      // 告警检测
      this.checkAlerts();
    },
    
    updateSignalAspects() {
      // 三显示自动闭塞信号机控制
      this.signals.forEach(signal => {
        // 跳过被锁定或手动模式的信号机
        if (signal.locked || signal.manual) return

        // S_C1 终点站保持红灯（除非调车让行时解锁）
        if (signal.id === 'S_C1') {
          // 如果autoLocked为true，强制保持红灯；否则允许调车让行逻辑控制
          if (signal.autoLocked !== false) {
            signal.aspect = 'R'
            signal.autoLocked = true
          }
          return
        }

        // S_B1特殊处理：检查SW_AB道岔状态
        if (signal.id === 'S_B1') {
          const swAB = this.switches.find(sw => sw.id === 'SW_AB')
          if (swAB && swAB.position === 'reverse') {
            // 道岔反位，检查上支线闭塞
            const branchBlock = this.blocks.find(b => b.id === 'BLK_SW_AB_UP1')
            const mainBlock1 = this.blocks.find(b => b.id === 'BLK_S_B1_BRANCH')
            const mainBlock2 = this.blocks.find(b => b.id === 'BLK_BRANCH_B2')

            if (branchBlock?.occupied) {
              signal.aspect = 'R'  // 支线占用 → 红灯
            } else if (mainBlock1?.occupied || mainBlock2?.occupied) {
              signal.aspect = 'Y'  // 支线空闲但主线占用 → 黄灯
            } else {
              signal.aspect = 'G'  // 支线和主线都空闲 → 绿灯
            }
            return
          }
        }

        // S_SW_AD特殊处理：检查SW_AD道岔状态
        if (signal.id === 'S_SW_AD') {
          const swAD = this.switches.find(sw => sw.id === 'SW_AD')
          if (swAD && swAD.position === 'reverse') {
            // 道岔反位，检查下支线闭塞
            const branchBlock = this.blocks.find(b => b.id === 'BLK_SW_AD_D1')
            const mainBlock1 = this.blocks.find(b => b.id === 'BLK_SW_AD_A2')
            const mainBlock2 = this.blocks.find(b => b.id === 'BLK_S_A2_B1')

            if (branchBlock?.occupied) {
              signal.aspect = 'R'  // 支线占用 → 红灯
            } else if (mainBlock1?.occupied || mainBlock2?.occupied) {
              signal.aspect = 'Y'  // 支线空闲但主线占用 → 黄灯
            } else {
              signal.aspect = 'G'  // 支线和主线都空闲 → 绿灯
            }
            return
          }
        }

        const config = SIGNAL_DETECTION_CONFIG[signal.id]
        if (!config) return

        const block1 = config.block1 ? this.blocks.find(b => b.id === config.block1) : null
        const block2 = config.block2 ? this.blocks.find(b => b.id === config.block2) : null

        // 三显示自动闭塞规则
        if (block1?.occupied) {
          signal.aspect = 'R'  // 前方闭塞分区被占用 → 红灯（禁止越过）
        } else if (block2?.occupied) {
          signal.aspect = 'Y'  // 前方仅1个分区空闲 → 黄灯（注意减速）
        } else {
          signal.aspect = 'G'  // 前方至少2个分区空闲 → 绿灯（畅通）
        }
      })
    },

    checkAlerts() {
      const alertStore = useAlertStore()

      // 检测每辆已调度的列车
      this.trains.forEach(train => {
        if (!train.isDispatched) return
        if (!train.alertFlags) train.alertFlags = {}

        // 1. 危险告警：列车距离过近（<50米）
        this.trains.forEach(otherTrain => {
          if (otherTrain.id === train.id || !otherTrain.isDispatched) return

          const distance = Math.abs(train.x - otherTrain.x)
          if (distance < 50 && Math.abs(train.y - otherTrain.y) < 20) {
            if (!train.alertFlags!.tooClose) {
              alertStore.addAlert('collision', 'danger',
                `列车 ${train.id} 与 ${otherTrain.id} 距离过近，存在撞车风险`,
                train.id)
              train.alertFlags!.tooClose = true
            }
          } else if (distance >= 60) {
            train.alertFlags!.tooClose = false
          }
        })

        // 2. 危险告警：路径冲突（同轨道且前方有车）
        const trainTrackType = this.getTrackType(train.y)
        this.trains.forEach(otherTrain => {
          if (otherTrain.id === train.id || !otherTrain.isDispatched) return

          const otherTrackType = this.getTrackType(otherTrain.y)
          if (trainTrackType === otherTrackType && otherTrain.x > train.x && otherTrain.x - train.x < 300) {
            if (!train.alertFlags!.pathConflict) {
              alertStore.addAlert('route', 'danger',
                `列车 ${train.id} 前方有列车 ${otherTrain.id}，存在路径冲突`,
                train.id)
              train.alertFlags!.pathConflict = true
            }
          } else if (otherTrain.x <= train.x || otherTrain.x - train.x >= 350) {
            train.alertFlags!.pathConflict = false
          }
        })

        // 3. 警告：黄灯限速
        const nextSignal = this.signals.find(s =>
          s.x > train.x &&
          s.x - train.x < 100 &&
          Math.abs(s.y - train.y) < 20
        )
        if (nextSignal && nextSignal.aspect === 'Y') {
          if (!train.alertFlags!.yellowLight) {
            alertStore.addAlert('signal', 'warning',
              `列车 ${train.id} 前方信号机 ${nextSignal.id} 为黄灯，限速80km/h`,
              train.id)
            train.alertFlags!.yellowLight = true
          }
        } else {
          train.alertFlags!.yellowLight = false
        }

        // 4. 警告：限速区间
        const activeTSR = this.tsrs.find(tsr =>
          tsr.active &&
          train.x >= tsr.x &&
          train.x <= tsr.x + tsr.w
        )
        if (activeTSR) {
          if (!train.alertFlags!.tsrLimit) {
            alertStore.addAlert('tsr', 'warning',
              `列车 ${train.id} 进入限速区间 ${activeTSR.id}，限速${activeTSR.limit}km/h`,
              train.id)
            train.alertFlags!.tsrLimit = true
          }
        } else {
          train.alertFlags!.tsrLimit = false
        }
      })
    },

    getTrackType(y: number) {
      if (y <= 70) return 'upper_branch';      // 上支路 (y=60及附近)
      if (y >= 80 && y < 130) return 'main';   // 主线 (y=90及附近，包含过渡区域100-130)
      if (y >= 130) return 'lower_branch';     // 下支路 (y=140及附近)
      return 'transition';                     // 其他过渡区域
    },

    canSwitchPosition(switchId: string) {
      const sw = this.switches.find(s => s.id === switchId)
      if (!sw) return { canSwitch: false, reason: '道岔不存在' }
      return { canSwitch: true, reason: '' }
    },

    toggleSwitch(switchId: string) {
      const sw = this.switches.find(s => s.id === switchId)
      if (!sw) return false

      sw.position = sw.position === 'normal' ? 'reverse' : 'normal'
      return true
    }
  },
})

const sim = useSimStore()
sim.trains.forEach(train => {
  train.x = train.pos
})

setInterval(() => {
  sim.updateTrains()
}, 100)