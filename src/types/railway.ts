// 核心类型定义 - 列车调度仿真系统
// 所有类型的权威定义，其他文件从此处导入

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
  track: 'U' | 'M' | 'D'
  targetTrack: 'main' | 'branch' | 'upper' | 'lower_branch' | 'upper_branch'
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
  stationRecords?: Array<{ station: string; time: number; stopped: boolean }>
  dispatchStartTime?: number
  positionHistory?: Array<{ time: number; x: number }>
  _prevStopped?: boolean
}

export type Cmd = {
  trainId: string
  type: 'route' | 'tsr' | 'timetable'
  payload: any
  time: string
}

export type Signal = {
  id: string
  x: number
  y: number
  aspect: 'R' | 'Y' | 'G'
  manual?: boolean
  autoLocked?: boolean
  locked?: boolean
}

export type Switch = {
  id: string
  x: number
  y: number
  position: 'normal' | 'reverse'
}

export type Crossing = {
  id: string
  x: number
  y: number
  state: 'open' | 'closed'
}

export type TSR = {
  id: string
  x: number
  w: number
  limit: number
  active: boolean
}

export type SelectableItem = {
  type: 'block' | 'signal' | 'switch' | 'crossing' | 'train' | 'tsr'
  id: string
}
