import type { Train, Block, Switch } from '@/stores/sim'

export interface Conflict {
  type: 'block_occupation' | 'switch_conflict' | 'time_conflict'
  trainIds: string[]
  location: string
  description: string
}

// 阶段1：占位实现，返回空数组
// 阶段2将实现完整的冲突检测算法
export function detectConflicts(_trains: Train[], _blocks: Block[], _switches: Switch[]): Conflict[] {
  return [] // 阶段2实现
}
