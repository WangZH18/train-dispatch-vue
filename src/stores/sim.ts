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
      { id: 'S_B1', x: 780, y: 90, aspect: 'Y' },
      { id: 'S_B2', x: 1120, y: 110, aspect: 'R' },
      // 新增：道岔保护信号（位于SW_AD之前，默认G表示允许直行通过）
      { id: 'S_SW_AD', x: 398, y: 90, aspect: 'G' },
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
  },
})