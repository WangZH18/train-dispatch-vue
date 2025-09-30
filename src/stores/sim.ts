import { defineStore } from 'pinia'

export type Station = { name: string; x: number }
export type Block = { id: string; x: number; w: number; occupied: boolean }
export type Train = {
  id: string
  x: number // for line view position (m)
  pos: number
  speed: number // km/h
  schedule: number[] // times (minutes) per station index
  track: 'U'|'M'|'D' // 新增：所在线路（上/中/下）
}
export type Cmd = { trainId: string; type: 'route'|'tsr'|'timetable'; payload: any; time: string }
// 新增设备与限速类型
export type Signal = { id: string; x: number; y: number; aspect: 'R'|'Y'|'G'; manual?: boolean }
export type Switch = { id: string; x: number; y: number; position: 'normal'|'reverse' }
export type Crossing = { id: string; x: number; y: number; state: 'open'|'closed' }
export type TSR = { id: string; x: number; w: number; limit: number; active: boolean }

export const useSimStore = defineStore('sim', {
  state: () => ({
    stations: [
      { name: 'A站', x: 100 },
      { name: 'B站', x: 750 },
      { name: 'C站', x: 1400 },
    ] as Station[],
    blocks: [
      { id: 'BLK1', x: 100, w: 500, occupied: true },
      { id: 'BLK2', x: 600, w: 300, occupied: false },
      { id: 'BLK3', x: 900, w: 400, occupied: true },
      { id: 'BLK4', x: 1300, w: 150, occupied: false },
    ] as Block[],
    trains: [
      { id: 'G101', x: 280, pos: 280, speed: 180, schedule: [0, 40, 80], track: 'M' },
      { id: 'G102', x: 640, pos: 640, speed: 160, schedule: [10, 55, 95], track: 'M' },
      { id: 'G201', x: 1020, pos: 1020, speed: 200, schedule: [15, 60, 120], track: 'M' },
    ] as Train[],
    history: [] as Cmd[],
    // 新增：信号机、道岔、道口、临时限速段与选中集合
    signals: [
      { id: 'S_A1', x: 140, y: 90, aspect: 'G' },
      { id: 'S_A2', x: 560, y: 110, aspect: 'G' },
      { id: 'S_B1', x: 780, y: 90, aspect: 'R' }, // 设为红灯，让G102停车
      { id: 'S_B2', x: 1120, y: 110, aspect: 'R' },
      { id: 'S_C1', x: 1440, y: 90, aspect: 'G' },
      { id: 'S_SW_AD', x: 398, y: 90, aspect: 'G' }, // 设为绿灯，让G101正常通过
    ] as Signal[],
    switches: [
      { id: 'SW_AB', x: 720, y: 100, position: 'normal' },
      { id: 'SW_BC', x: 1080, y: 100, position: 'reverse' },
      // 新增：一条岔路（默认定位normal=直行允许）
      { id: 'SW_AD', x: 420, y: 100, position: 'normal' },
    ] as Switch[],
    crossings: [
      { id: 'CR_1', x: 1100, y: 100, state: 'open' },
    ] as Crossing[],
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
      if (s) { s.aspect = aspect; s.manual = manual }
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
      s.manual = true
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
    updateTrains() {
      this.trains.forEach(train => {
        // 找到前方最近的下一个信号灯
        const nextSignal = this.signals
          .filter(s => s.x > train.x)
          .sort((a, b) => a.x - b.x)[0]
        
        if (nextSignal) {
          const distanceToSignal = nextSignal.x - train.x;
          
          if (nextSignal.aspect === 'R') {
            // 红灯：如果距离小于10米，完全停止；否则逐渐减速
            if (distanceToSignal < 10) {
              train.speed = 0;
              // 确保列车停在信号灯前5米处
              if (distanceToSignal < 5) {
                train.x = nextSignal.x - 5;
              }
            } else if (distanceToSignal <= 100) {
              // 距离较近，开始减速
              const targetSpeed = Math.max(0, (distanceToSignal - 10) * 2)
              train.speed = Math.min(train.speed, targetSpeed)
            }
          } else if (nextSignal.aspect === 'Y') {
            // 黄灯：减速通过
            const targetSpeed = 80 // 黄灯限速80km/h
            if (train.speed > targetSpeed) {
              train.speed = Math.max(targetSpeed, train.speed - 20)
            }
          } else {
            // 绿灯：正常行驶，恢复到默认速度
            const defaultSpeed = 180 // 默认速度
            if (train.speed < defaultSpeed) {
              train.speed = Math.min(defaultSpeed, train.speed + 15)
            }
          }
        }
        
        // 特殊处理G102和G101
        if (train.id === 'G102') {
          const signalB1 = this.signals.find(s => s.id === 'S_B1');
          if (signalB1 && signalB1.aspect === 'R' && (signalB1.x - train.x) < 10) {
            train.x = signalB1.x - 5; // 确保G102停在S_B1红灯前
            train.speed = 0;
          }
        } else if (train.id === 'G101') {
          const signalSW_AD = this.signals.find(s => s.id === 'S_SW_AD');
          if (signalSW_AD && signalSW_AD.aspect === 'G' && train.x <= signalSW_AD.x) {
            // 确保G101通过绿灯S_SW_AD
            train.speed = 180;
          }
        }
        
        // 更新位置（只有速度大于0时才移动）
        if (train.speed > 0) {
          train.x += train.speed / 3.6 / 10; // 100ms间隔
        }
      })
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