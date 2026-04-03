// 线路配置数据 - 站点、闭塞区间、信号机、道岔等初始数据
import type { Station, Block, Signal, Switch, TSR } from '@/types/railway'

// 信号机自动控制检测配置：每个信号机关联的前方闭塞区间
export const SIGNAL_DETECTION_CONFIG: Record<string, { block1: string | null; block2: string | null }> = {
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

// 车站配置
export const INITIAL_STATIONS: Station[] = [
  { name: 'A站', x: 100 },
  { name: 'B站', x: 650 },
  { name: 'C站', x: 1420 },
  { name: 'D站', x: 920 },
]

// 闭塞区间配置
export const INITIAL_BLOCKS: Block[] = [
  // 主线轨道段
  { id: 'BLK_A_S_A1', x: 100, w: 140, occupied: false },        // A站(100) 到 S_A1(240)
  { id: 'BLK_S_A1_SW_AD', x: 240, w: 158, occupied: false },    // S_A1(240) 到 S_SW_AD(398)
  { id: 'BLK_SW_AD_A2', x: 404, w: 156, occupied: false },      // S_SW_AD(404) 到 S_A2(560)
  { id: 'BLK_S_A2_B1', x: 560, w: 221, occupied: true },        // S_A2(560) 到 S_B1(781)
  { id: 'BLK_S_B1_BRANCH', x: 781, w: 169, occupied: false },   // S_B1(781) 到 S_BRANCH_END(950)
  { id: 'BLK_BRANCH_B2', x: 950, w: 170, occupied: false },     // S_BRANCH_END(950) 到 S_B2(1120)
  { id: 'BLK_S_B2_C1', x: 1120, w: 320, occupied: false },      // S_B2(1120) 到 S_C1(1440)
  // 支线轨道段 - "\__/"形状连接到主线中部
  { id: 'BLK_SW_AD_D1', x: 404, w: 96, occupied: false },       // 从道岔SW_AD下降段
  { id: 'BLK_D1_FLAT', x: 500, w: 350, occupied: false },       // 支线水平段
  { id: 'BLK_FLAT_B1', x: 850, w: 100, occupied: false },       // 从水平段上升到主线中部
  // SW_AB上方支线轨道段
  { id: 'BLK_SW_AB_UP1', x: 781, w: 119, occupied: false },     // SW_AB上方支线第一段
  { id: 'BLK_UP1_UP2', x: 900, w: 270, occupied: false },       // 上方支线水平段
  { id: 'BLK_UP2_C1', x: 1170, w: 270, occupied: false },       // 上方支线连接到S_C1
]

// 信号机配置
export const INITIAL_SIGNALS: Signal[] = [
  { id: 'S_A1', x: 240, y: 90, aspect: 'G' },
  { id: 'S_A2', x: 560, y: 90, aspect: 'G' },
  { id: 'S_B1', x: 780, y: 90, aspect: 'G' },
  { id: 'S_B2', x: 1120, y: 90, aspect: 'G' },
  { id: 'S_C1', x: 1440, y: 90, aspect: 'R', autoLocked: true },
  { id: 'S_SW_AD', x: 398, y: 90, aspect: 'G' },
  { id: 'S_D1', x: 850, y: 140, aspect: 'G' },
  { id: 'S_BRANCH_END', x: 950, y: 90, aspect: 'G' },
  { id: 'S_UP2', x: 1170, y: 60, aspect: 'G' },
]

// 道岔配置
export const INITIAL_SWITCHES: Switch[] = [
  { id: 'SW_AB', x: 781, y: 100, position: 'normal' },
  { id: 'SW_AD', x: 404, y: 100, position: 'normal' },
]

// 临时限速段配置
export const INITIAL_TSR: TSR[] = [
  { id: 'TSR_BLK3', x: 940, w: 200, limit: 120, active: true },
]
