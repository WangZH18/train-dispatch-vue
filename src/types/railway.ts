// 基础类型定义
export type Station = {
  name: string
  x: number
}

export type Block = {
  id: string
  x: number
  w: number
  occupied: boolean
}

export type TrainType = 'passenger' | 'freight' | 'highSpeed'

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
  hasArrived: boolean
  arrivedTime?: number
  hasShunted?: boolean
  targetPath?: 'main' | 'upper' | 'lower'
  plannedRoute?: string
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

export type Command = {
  trainId: string
  type: 'route' | 'tsr' | 'timetable'
  payload: any
  time: string
}

export type SelectableItem = {
  type: 'block' | 'signal' | 'switch' | 'crossing' | 'train' | 'tsr'
  id: string
}

// 新增：普速站专用类型
export type TrackType = 'main' | 'arrival-departure' | 'freight' | 'locomotive'

export type Track = {
  id: string
  name: string
  y: number
  type: TrackType
  length: number
}

export type StationLayout = '6-track' | '8-track'

// 告警系统类型定义
export type AlertLevel = 'info' | 'warning' | 'danger'

export type AlertType = 'collision' | 'route_conflict' | 'speed_limit'

export interface Alert {
  id: string
  type: AlertType
  level: AlertLevel
  message: string
  timestamp: Date
  trainId?: string
}

// AI调度规划类型定义
export type TrainPath = 'main' | 'upper' | 'lower'

export interface TrainRoutePlan {
  id: string
  route: string
  path: TrainPath
  switches: Record<string, 'normal' | 'reverse'>
  estimatedTime: string
}

export interface DispatchPlan {
  trains: TrainRoutePlan[]
  description: string
}
