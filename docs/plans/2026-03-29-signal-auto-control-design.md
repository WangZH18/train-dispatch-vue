# 信号机自动控制系统设计

## 概述

实现基于闭塞区间占用状态的三色信号自动控制系统，包括绿灯通行、黄灯限速、红灯停车逻辑。

## 需求

### 信号显示逻辑
- **绿灯（G）**：前方两个闭塞区间都空闲
- **黄灯（Y）**：前方两个闭塞区间中有一个被占用
- **红灯（R）**：下一个闭塞区间被占用

### 列车响应行为
- **红灯**：列车停车（speed = 0）
- **黄灯**：列车限速 80 km/h
- **绿灯**：正常通行

### 控制优先级
自动控制优先，但允许临时手动干预（下一帧会被自动控制覆盖）

### 特殊处理
- S_C1 终点站信号机保持红灯
- S_B2、S_UP2 只检测一个区间（接近终点）

## 技术设计

### 1. 信号机检测配置

在 `sim.ts` 中定义配置常量：

```typescript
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
```

### 2. 自动信号控制逻辑

修改 `updateSignalAspects()` 方法：

```typescript
updateSignalAspects() {
  this.signals.forEach(signal => {
    const config = SIGNAL_DETECTION_CONFIG[signal.id]
    if (!config) return

    // S_C1 终点站保持红灯
    if (signal.id === 'S_C1') {
      signal.aspect = 'R'
      return
    }

    const block1 = config.block1 ? this.blocks.find(b => b.id === config.block1) : null
    const block2 = config.block2 ? this.blocks.find(b => b.id === config.block2) : null

    // 三色信号逻辑
    if (block1?.occupied) {
      signal.aspect = 'R'  // 下一区间占用 → 红灯
    } else if (block2?.occupied) {
      signal.aspect = 'Y'  // 第二区间占用 → 黄灯
    } else {
      signal.aspect = 'G'  // 两区间都空闲 → 绿灯
    }
  })
}
```

### 3. 列车响应信号机

在 `updateTrains()` 方法中添加信号检测：

```typescript
// 检测前方信号机（100像素范围内）
const nextSignal = this.signals.find(s =>
  s.x > train.x &&
  s.x - train.x < 100 &&
  Math.abs(s.y - train.y) < 20
)

if (nextSignal) {
  if (nextSignal.aspect === 'R') {
    train.speed = 0  // 红灯停车
  } else if (nextSignal.aspect === 'Y' && train.speed > 80) {
    train.speed = 80  // 黄灯限速80
  }
  // 绿灯不限制速度
}
```

### 4. 手动控制保留

SignalView 中的手动控制功能保持不变，但自动控制会在下一帧覆盖手动设置。

## 实施步骤

1. 在 sim.ts 顶部添加 SIGNAL_DETECTION_CONFIG 常量
2. 重写 updateSignalAspects() 方法
3. 在 updateTrains() 中添加信号响应逻辑
4. 测试各种场景

## 测试场景

- 单列车通过多个信号机
- 两列车追踪运行
- 终点站 S_C1 保持红灯
- 手动控制被自动覆盖
