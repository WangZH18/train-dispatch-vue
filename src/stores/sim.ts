import { defineStore } from 'pinia'

export type Station = { name: string; x: number }
export type Block = { id: string; x: number; w: number; occupied: boolean }
export type Train = {
  id: string
  x: number // for line view position (m)
  y: number // for vertical position (m)
  pos: number
  speed: number // km/h
  schedule: number[] // times (minutes) per station index
  track: 'U'|'M'|'D' // 新增：所在线路（上/中/下）
  targetTrack: 'main'|'branch'|'upper' // 列车的目标轨道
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
      { name: 'D站', x: 950 }, // 支线终点站，对应支路末端
    ] as Station[],
    blocks: [
      // 主线轨道段
      { id: 'BLK_S_A1_SW_AD', x: 140, w: 259, occupied: false }, // S_A1(140) 到 S_SW_AD(399)
      { id: 'BLK_SW_AD_A2', x: 404, w: 156, occupied: false },   // S_SW_AD(398) 到 S_A2(560)
      { id: 'BLK_S_A2_B1', x: 560, w: 221, occupied: true },    // S_A2(560) 到 S_B1(781)
      { id: 'BLK_S_B1_BRANCH', x: 781, w: 169, occupied: false },   // S_B1(781) 到 S_BRANCH_END(950)
      { id: 'BLK_BRANCH_B2', x: 950, w: 170, occupied: false },   // S_BRANCH_END(950) 到 S_B2(1120)
      { id: 'BLK_S_B2_C1', x: 1120, w: 320, occupied: false },  // S_B2(1120) 到 S_C1(1440)
      // 支线轨道段 - "\__/"形状连接到主线中部
      { id: 'BLK_SW_AD_D1', x: 404, w: 96, occupied: false },  // 从道岔SW_AD下降段
      { id: 'BLK_D1_FLAT', x: 500, w: 350, occupied: false },   // 支线水平段
      { id: 'BLK_FLAT_B1', x: 850, w: 100, occupied: false },   // 从水平段上升到主线中部
      // SW_AB上方支线轨道段
      { id: 'BLK_SW_AB_UP1', x: 781, w: 119, occupied: false },  // SW_AB上方支线第一段
      { id: 'BLK_UP1_UP2', x: 900, w: 270, occupied: false },   // 上方支线水平段
      { id: 'BLK_UP2_C1', x: 1170, w: 270, occupied: false },    // 上方支线连接到S_C1
    ] as Block[],
    trains: [
      { id: 'G101', x: 280, y: 100, pos: 280, speed: 180, schedule: [0, 40, 80], track: 'M', targetTrack: 'main' },
      { id: 'G102', x: 640, y: 100, pos: 640, speed: 160, schedule: [10, 55, 95], track: 'M', targetTrack: 'main' },
      { id: 'G201', x: 1300, y: 100, pos: 1300, speed: 200, schedule: [15, 60, 120], track: 'M', targetTrack: 'main' }, // 向左移动到BLK_S_B2_C1路段内
    ] as Train[],
    history: [] as Cmd[],
    // 新增：信号机、道岔、道口、临时限速段与选中集合
    signals: [
      { id: 'S_A1', x: 240, y: 90, aspect: 'R' },
      { id: 'S_A2', x: 560, y: 90, aspect: 'R' },
      { id: 'S_B1', x: 780, y: 90, aspect: 'R' },
      { id: 'S_B2', x: 1120, y: 90, aspect: 'R' },
      { id: 'S_C1', x: 1440, y: 90, aspect: 'R' },
      { id: 'S_SW_AD', x: 398, y: 90, aspect: 'R' },
      { id: 'S_D1', x: 850, y: 140, aspect: 'R' }, // 支线信号灯，位于BLK_D1_FLAT和BLK_FLAT_B1交接处
      { id: 'S_BRANCH_END', x: 950, y: 90, aspect: 'R' }, // 新支路末尾信号灯，分割主线闭塞区间
      { id: 'S_UP2', x: 1170, y: 60, aspect: 'R' }, // 上方支线信号灯，位于BLK_UP1_UP2和BLK_UP2_C1交接处
    ] as Signal[],
    switches: [
      { id: 'SW_AB', x: 781, y: 100, position: 'normal' },
      { id: 'SW_BC', x: 1080, y: 100, position: 'reverse' },
      // 新增：一条岔路（默认定位normal=直行允许）
      { id: 'SW_AD', x: 404, y: 100, position: 'normal' },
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
        // 根据道岔位置和列车位置确定下一个信号灯
        let nextSignal = null;
        
        // 特殊处理道岔SW_AD附近的列车
        const switchAD = this.switches.find(sw => sw.id === 'SW_AD');
        const switchAB = this.switches.find(sw => sw.id === 'SW_AB');
        
        if (switchAD && Math.abs(train.x - switchAD.x) < 20) {
          // 列车接近道岔SW_AD时，根据道岔位置决定路径
          if (switchAD.position === 'normal') {
            // 定位（直行）：查找主线上的下一个信号灯
            nextSignal = this.signals
              .filter(s => s.x > train.x && s.y <= 110) // 主线信号灯
              .sort((a, b) => a.x - b.x)[0];
          } else {
            // 反位（岔向）：查找支线上的信号灯
            nextSignal = this.signals.find(s => s.id === 'S_D1');
          }
        } else if (switchAB && Math.abs(train.x - switchAB.x) < 20) {
          // 列车接近道岔SW_AB时，根据道岔位置决定路径
          if (switchAB.position === 'normal') {
            // 定位（直行）：查找主线上的下一个信号灯
            nextSignal = this.signals
              .filter(s => s.x > train.x && s.y <= 110) // 主线信号灯
              .sort((a, b) => a.x - b.x)[0];
          } else {
            // 反位（上方支线）：查找上方支线或主线上的信号灯
            nextSignal = this.signals
              .filter(s => s.x > train.x && s.y <= 110) // 主线信号灯
              .sort((a, b) => a.x - b.x)[0];
          }
        } else {
          // 不在道岔附近时，根据列车当前位置精确查找同一轨道上的下一个信号灯
          nextSignal = this.signals
            .filter(s => {
              // 首先确保信号灯在列车前方
              if (s.x <= train.x) return false;
              
              // 根据列车的y坐标位置判断所在轨道，并匹配相应的信号灯
              if (train.y >= 130) {
                // 支线水平段（y=140附近）：只查找支线信号灯
                return s.y >= 130; // 支线信号灯S_D1的y=140
              } else if (train.y >= 110 && train.y < 130) {
                // 支线下降/上升段（y=100-140之间）：查找支线和主线信号灯
                return s.y >= 90; // 包括支线和主线信号灯
              } else if (train.y <= 70) {
                // 上方支线（y=60附近）：只查找上方支线信号灯
                return s.y <= 70; // 上方支线信号灯S_UP2的y=60
              } else if (train.y > 70 && train.y < 110) {
                // 上方支线过渡段（y=60-100之间）：查找上方支线和主线信号灯
                return s.y <= 100; // 包括上方支线和主线信号灯
              } else {
                // 主线（y=100附近）：只查找主线信号灯
                return s.y >= 85 && s.y <= 100; // 主线信号灯的y=90
              }
            })
            .sort((a, b) => a.x - b.x)[0];
        }
        
        if (nextSignal) {
          const distanceToSignal = nextSignal.x - train.x;
          
          if (nextSignal.aspect === 'R') {
            // 红灯：如果距离小于15米，完全停止；否则逐渐减速
            if (distanceToSignal < 15) {
              train.speed = 0;
              // 确保列车停在信号灯前10米处
              if (distanceToSignal < 10) {
                train.x = nextSignal.x - 10;
              }
            } else if (distanceToSignal <= 150) {
              // 距离较近，开始减速 - 使用更合理的减速曲线
              // 在150米距离开始减速，使用平方根函数实现平滑减速
              const normalizedDistance = Math.max(0, distanceToSignal - 10) / 140; // 归一化到0-1
              const targetSpeed = Math.max(30, Math.sqrt(normalizedDistance) * 120); // 最低30km/h，最高120km/h
              train.speed = Math.min(train.speed, targetSpeed);
            }
          } else if (nextSignal.aspect === 'Y') {
            // 黄灯：减速通过，允许驶入下一道路
            const targetSpeed = 80 // 黄灯限速80km/h
            if (train.speed > targetSpeed) {
              train.speed = Math.max(targetSpeed, train.speed - 20)
            }
            // 黄灯时允许通过信号灯，但保持减速状态
            if (distanceToSignal < 5 && train.speed > 0) {
              // 通过信号灯后继续以限速行驶
              train.speed = Math.min(train.speed, targetSpeed)
            }
          } else {
            // 绿灯：正常行驶，恢复到默认速度
            const defaultSpeed = 180 // 默认速度
            if (train.speed < defaultSpeed) {
              train.speed = Math.min(defaultSpeed, train.speed + 15)
            }
          }
        }
        
        // 更新列车位置和高度
        if (train.speed > 0) {
          const oldX = train.x;
          train.x += train.speed / 3.6 / 10; // 100ms间隔
          
          // 更新列车y坐标（高度）
          // 处理SW_AD道岔
          if (switchAD) {
            // 检查列车是否正在通过SW_AD道岔
            const isPassingSwitchAD = Math.abs(train.x - switchAD.x) < 20;
            
            if (isPassingSwitchAD) {
              // 列车正在通过SW_AD道岔，根据道岔位置决定路径
              if (switchAD.position === 'reverse') {
                // 设置列车目标为支线
                train.targetTrack = 'branch';
              } else {
                // 设置列车目标为主线
                train.targetTrack = 'main';
              }
            }
            
            // 根据列车的目标轨道更新位置
            if (train.targetTrack === 'branch' && train.x >= switchAD.x) {
              // 列车已选择支线路径，按照"\__/"形状的三段区间计算高度
              if (train.x <= 500) {
                // BLK_SW_AD_D1 下降段 (404-500)：从y=100下降到y=140
                const progress = (train.x - switchAD.x) / (500 - switchAD.x);
                train.y = 100 + progress * 40; // 从100下降到140
              } else if (train.x <= 850) {
                // BLK_D1_FLAT 水平段 (500-850)：保持y=140
                train.y = 140;
              } else if (train.x <= 950) {
                // BLK_FLAT_B1 上升段 (850-950)：从y=140上升到y=100
                const progress = (train.x - 850) / (950 - 850);
                train.y = 140 - progress * 40; // 从140上升到100
              } else {
                // 超过支路末端，回到主线高度
                train.y = 100;
              }
            }
          }
          
          // 处理SW_AB道岔
          if (switchAB) {
            // 检查列车是否正在通过SW_AB道岔
            const isPassingSwitchAB = Math.abs(train.x - switchAB.x) < 20;
            
            if (isPassingSwitchAB) {
              // 列车正在通过SW_AB道岔，根据道岔位置决定路径
              if (switchAB.position === 'reverse') {
                // 设置列车目标为上方支线
                train.targetTrack = 'upper';
              } else {
                // 设置列车目标为主线
                train.targetTrack = 'main';
              }
            }
            
            // 根据列车的目标轨道更新位置
            if (train.targetTrack === 'upper' && train.x >= switchAB.x) {
              // 列车已选择上方支线路径
              if (train.x <= 900) {
                // BLK_SW_AB_UP1 上升段 (781-900)：从y=100上升到y=60
                const progress = (train.x - switchAB.x) / (900 - switchAB.x);
                train.y = 100 - progress * 40; // 从100上升到60
              } else if (train.x <= 1170) {
                // BLK_UP1_UP2 水平段 (900-1170)：保持y=60
                train.y = 60;
              } else if (train.x <= 1440) {
                  // BLK_UP2_C1 下降段 (1170-1440)：从y=60下降到y=100
                  const progress = (train.x - 1170) / (1440 - 1170);
                  train.y = 60 + progress * 40; // 从60下降到100
                } else {
                  // 超过上方支路末端，回到主线高度
                  train.y = 100;
                }
            } else if (train.targetTrack !== 'branch' && train.targetTrack !== 'upper') {
              train.y = 100; // 主线高度
            }
          }
        }
      })
      
      // 自动信号灯锁定逻辑
      this.updateSignalAspects();
    },
    
    updateSignalAspects() {
      // 根据闭塞区间占用状态自动设置信号灯（仅自动变红，不自动变绿）
      this.signals.forEach(signal => {
        let controlledBlock = null;
        if (signal.id === 'S_A1') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_S_A1_SW_AD');
        } else if (signal.id === 'S_SW_AD') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_SW_AD_A2');
        } else if (signal.id === 'S_A2') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_S_A2_B1');
        } else if (signal.id === 'S_B1') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_S_B1_BRANCH');
        } else if (signal.id === 'S_B2') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_S_B2_C1');
        } else if (signal.id === 'S_BRANCH_END') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_BRANCH_B2');
        } else if (signal.id === 'S_UP2') {
          controlledBlock = this.blocks.find(b => b.id === 'BLK_S_B2_C1');
        }
        
        if (controlledBlock && controlledBlock.occupied) {
          // 闭塞区间被占用时强制设为红灯，覆盖手动设置
          signal.aspect = 'R';
          signal.autoLocked = true; // 标记为自动锁定状态
        } else if (controlledBlock && !controlledBlock.occupied && signal.autoLocked) {
          // 闭塞区间空闲且之前被自动锁定时，仅清除锁定标记，不自动变绿
          signal.autoLocked = false;
          // 移除自动变绿功能：不再自动设置为绿灯，需要手动控制
        }
      });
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