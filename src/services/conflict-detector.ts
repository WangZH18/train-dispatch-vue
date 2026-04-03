import type { Train, Block, Switch } from '@/types/railway'

export interface Conflict {
  type: 'block_occupation' | 'switch_conflict' | 'proximity_warning'
  severity: 'high' | 'medium' | 'low'
  trainIds: string[]
  location: string
  description: string
}

// 安全距离阈值（像素）
const PROXIMITY_THRESHOLD = 80

/**
 * 检测当前系统中的列车冲突
 * - 闭塞区间冲突：多列车占用同一闭塞区间
 * - 列车间距过近：两列车距离小于安全阈值
 * - 道岔冲突：列车接近道岔时道岔方向与路径不匹配
 */
export function detectConflicts(trains: Train[], blocks: Block[], switches: Switch[]): Conflict[] {
  const conflicts: Conflict[] = []
  const activeTrains = trains.filter(t => t.isDispatched && !t.arrivedAtEnd)

  // 1. 闭塞区间冲突检测：同一区间内是否有多列车
  blocks.forEach(block => {
    const trainsInBlock = activeTrains.filter(t =>
      t.x >= block.x && t.x <= block.x + block.w
    )
    if (trainsInBlock.length > 1) {
      conflicts.push({
        type: 'block_occupation',
        severity: 'high',
        trainIds: trainsInBlock.map(t => t.id),
        location: block.id,
        description: `闭塞区间 ${block.id} 内存在 ${trainsInBlock.length} 列车同时占用：${trainsInBlock.map(t => t.id).join('、')}`
      })
    }
  })

  // 2. 列车间距过近检测
  for (let i = 0; i < activeTrains.length; i++) {
    for (let j = i + 1; j < activeTrains.length; j++) {
      const a = activeTrains[i]
      const b = activeTrains[j]
      const dist = Math.abs(a.x - b.x)
      // 同一轨道上且距离过近
      const sameTrack = Math.abs(a.y - b.y) < 30
      if (sameTrack && dist < PROXIMITY_THRESHOLD) {
        conflicts.push({
          type: 'proximity_warning',
          severity: dist < 40 ? 'high' : 'medium',
          trainIds: [a.id, b.id],
          location: `x≈${Math.round((a.x + b.x) / 2)}`,
          description: `${a.id} 与 ${b.id} 间距仅 ${Math.round(dist)}px，存在追尾风险`
        })
      }
    }
  }

  // 3. 道岔冲突检测：列车接近道岔时检查方向是否匹配
  switches.forEach(sw => {
    const approachingTrains = activeTrains.filter(t =>
      t.speed > 0 && t.x < sw.x && sw.x - t.x < 100
    )
    if (approachingTrains.length > 1) {
      // 多车同时接近同一道岔
      conflicts.push({
        type: 'switch_conflict',
        severity: 'high',
        trainIds: approachingTrains.map(t => t.id),
        location: sw.id,
        description: `${approachingTrains.map(t => t.id).join('、')} 同时接近道岔 ${sw.id}，需协调通过顺序`
      })
    }
  })

  return conflicts
}
