# AI智能调度系统升级计划

## Context（背景）

当前系统已实现基础的AI对话功能，但AI助手只能提供文字建议，无法自动分析冲突并生成可执行的调度方案。用户希望实现以下场景：

**目标场景**：
1. 用户创建两辆列车（例如：A站→C站快车120km/h，B站→C站慢车80km/h）
2. 两辆列车可能在路径上发生冲突（例如都需要经过某个闭塞区间）
3. 用户点击"请求AI调度规划"
4. AI自动分析系统状态，检测冲突，生成调度方案（JSON格式）
5. 用户点击"一键应用"，系统自动执行：
   - 设置信号机（红/黄/绿）
   - 控制道岔（定位/反位）
   - 限制列车速度
   - 安排列车停车等待
6. 两辆列车按照调度方案安全到达各自终点站

**为什么需要这个改造**：
- 当前AI只能"说"不能"做"，缺乏实用价值
- 手动调度复杂场景容易出错
- 毕业设计需要展示AI的实际应用能力

## 用户需求确认

通过多轮问答，已确认以下技术决策：

| 决策项 | 选择 |
|--------|------|
| AI输出格式 | 结构化JSON指令 |
| 冲突检测逻辑 | 时空轨迹交叉 + 闭塞区间占用 + 到达时间冲突 |
| 冲突解决原则 | 快车优先 |
| 路径规划 | AI灵活决定是否经过D站 |
| 调度方案内容 | 信号机控制 + 道岔控制 + 列车速度限制 + 列车停车等待 |
| 执行方式 | 一键直接执行 |
| 轨道长度定义 | 使用闭塞区间宽度（1像素=0.01km） |
| B站位置调整 | 从x=750移动到x=650 |
| 删除无用设备 | 删除SW_BC道岔和CR_1道口 |

## 实施方案：渐进式开发（推荐）

采用4阶段渐进式开发，每个阶段独立可验证，降低风险。

### 阶段1：基础框架（2天，必须完成）✅ 已完成

**目标**：AI能生成JSON指令并一键执行

**核心功能**：
1. AI返回结构化JSON调度方案
2. 前端解析JSON并执行操作
3. 用户可以看到调度方案被应用到线路视图

**不包含**：
- 复杂的冲突检测算法（AI自己判断）
- 时间预测（AI基于经验判断）

**工作量**：约8-10小时

### 阶段2：冲突检测（1天，重要）

**目标**：系统能自动检测列车冲突

**核心功能**：
1. 闭塞区间占用冲突检测
2. 道岔互斥冲突检测
3. 到达时间冲突检测（简化版）

**工作量**：约4-6小时

### 阶段3：速度控制（1.5天，重要）

**目标**：实现快车优先的调度策略

**核心功能**：
1. 列车速度动态调整
2. 停车等待逻辑
3. 快车优先算法

**工作量**：约6-8小时

### 阶段4：时间预测（可选，锦上添花）

**目标**：精确计算列车到达时间

**核心功能**：
1. 基于轨道长度和速度计算ETA
2. 时空轨迹交叉检测

**工作量**：约4-6小时

---

## 阶段1详细设计

### 1.1 新增文件

#### `src/services/conflict-detector.ts`（冲突检测服务）

```typescript
// 阶段1：占位实现，返回空数组
export function detectConflicts(trains: Train[], blocks: Block[], switches: Switch[]): Conflict[] {
  return [] // 阶段2实现
}

export interface Conflict {
  type: 'block_occupation' | 'switch_conflict' | 'time_conflict'
  trainIds: string[]
  location: string
  description: string
}
```

#### `src/services/dispatch-executor.ts`（调度执行引擎）

```typescript
import { useSimStore } from '@/stores/sim'

export interface DispatchPlan {
  signals: Array<{ id: string; aspect: 'R' | 'Y' | 'G' }>
  switches: Array<{ id: string; position: 'normal' | 'reverse' }>
  trains: Array<{ id: string; targetSpeed: number; waitAt?: string }>
  description: string
}

export function executeDispatchPlan(plan: DispatchPlan): void {
  const sim = useSimStore()

  // 执行信号机控制
  plan.signals.forEach(sig => {
    sim.setSignalAspect(sig.id, sig.aspect, true)
  })

  // 执行道岔控制
  plan.switches.forEach(sw => {
    sim.setSwitchPosition(sw.id, sw.position)
  })

  // 执行列车速度控制
  plan.trains.forEach(trainCmd => {
    const train = sim.trains.find(t => t.id === trainCmd.id)
    if (train) {
      train.speed = trainCmd.targetSpeed
      // waitAt逻辑在阶段3实现
    }
  })
}
```

### 1.2 修改文件

#### `src/services/ai.ts`（AI服务）

新增函数：

```typescript
export async function generateDispatchPlan(
  systemSnapshot: any,
  conflicts: Conflict[]
): Promise<DispatchPlan> {
  const prompt = `
【调度任务】
请为以下铁路系统生成调度方案，解决列车冲突。

【系统状态】
${formatSystemState(systemSnapshot)}

【冲突列表】
${conflicts.length > 0 ? conflicts.map(c => c.description).join('\n') : '暂无检测到冲突'}

【线路设备】
- 信号机：S_A1, S_A2, S_B1, S_B2, S_C1, S_SW_AD, S_D1, S_BRANCH_END, S_UP2
- 道岔：SW_AB(定位=主线,反位=上支线), SW_AD(定位=主线,反位=下支线到D站)
- 车站：A站(x=100), B站(x=650), C站(x=1400), D站(x=950)

【调度原则】
1. 快车优先通行
2. 避免闭塞区间冲突
3. 合理使用道岔分流
4. 必要时让慢车停车等待

【输出要求】
请严格按照以下JSON格式输出调度方案（不要包含任何其他文字）：

{
  "signals": [
    {"id": "S_A1", "aspect": "G"},
    {"id": "S_B1", "aspect": "R"}
  ],
  "switches": [
    {"id": "SW_AD", "position": "normal"}
  ],
  "trains": [
    {"id": "G101", "targetSpeed": 120},
    {"id": "K201", "targetSpeed": 0, "waitAt": "B站"}
  ],
  "description": "让快车G101优先通过主线，慢车K201在B站停车等待"
}
`

  const systemPrompt = `你是一名专业的铁路调度员，负责4站线路（A-B-C-D）的列车调度。你必须严格按照JSON格式输出调度方案，不要包含任何解释性文字。`

  const response = await callDeepSeek(prompt, systemPrompt)

  // 提取JSON（处理AI可能返回的markdown代码块）
  let jsonStr = response.trim()
  if (jsonStr.startsWith('```json')) {
    jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '')
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/```\n?/g, '')
  }

  try {
    return JSON.parse(jsonStr)
  } catch (e) {
    throw new Error('AI返回的JSON格式无效：' + jsonStr)
  }
}
```

#### `src/stores/ai.ts`（AI Store）

新增state和action：

```typescript
state: () => ({
  // ... 现有state
  currentDispatchPlan: null as DispatchPlan | null,
  isGeneratingPlan: false
}),

actions: {
  // ... 现有actions

  async generateDispatchPlan() {
    this.isGeneratingPlan = true
    try {
      const sim = useSimStore()
      const snapshot = sim.getSystemSnapshot()
      const conflicts = detectConflicts(sim.trains, sim.blocks, sim.switches)

      const plan = await generateDispatchPlan(snapshot, conflicts)
      this.currentDispatchPlan = plan

      // 添加AI消息显示方案
      this.addMessage({
        role: 'assistant',
        content: `已生成调度方案：${plan.description}`,
        timestamp: new Date()
      })

      return plan
    } catch (error: any) {
      this.addMessage({
        role: 'assistant',
        content: `生成调度方案失败：${error.message}`,
        timestamp: new Date()
      })
      throw error
    } finally {
      this.isGeneratingPlan = false
    }
  },

  executeCurrentPlan() {
    if (!this.currentDispatchPlan) {
      throw new Error('没有可执行的调度方案')
    }
    executeDispatchPlan(this.currentDispatchPlan)
    this.addMessage({
      role: 'assistant',
      content: '调度方案已应用到线路视图',
      timestamp: new Date()
    })
  }
}
```

---

## 阶段2-4概要设计

### 阶段2：冲突检测

在`conflict-detector.ts`中实现：

```typescript
export function detectConflicts(trains: Train[], blocks: Block[], switches: Switch[]): Conflict[] {
  const conflicts: Conflict[] = []

  // 1. 闭塞区间占用冲突
  for (let i = 0; i < trains.length; i++) {
    for (let j = i + 1; j < trains.length; j++) {
      const train1 = trains[i]
      const train2 = trains[j]

      // 检查两辆列车的路径是否经过相同闭塞区间
      const path1 = predictTrainPath(train1)
      const path2 = predictTrainPath(train2)
      const commonBlocks = path1.filter(b => path2.includes(b))

      if (commonBlocks.length > 0) {
        conflicts.push({
          type: 'block_occupation',
          trainIds: [train1.id, train2.id],
          location: commonBlocks[0],
          description: `${train1.id}和${train2.id}可能在${commonBlocks[0]}发生冲突`
        })
      }
    }
  }

  // 2. 道岔互斥冲突（简化实现）
  // 3. 到达时间冲突（简化实现）

  return conflicts
}
```

### 阶段3：速度控制

在`dispatch-executor.ts`中增强：

```typescript
export function executeDispatchPlan(plan: DispatchPlan): void {
  const sim = useSimStore()

  // ... 现有代码

  // 增强：列车停车等待逻辑
  plan.trains.forEach(trainCmd => {
    const train = sim.trains.find(t => t.id === trainCmd.id)
    if (train) {
      if (trainCmd.waitAt) {
        // 在指定站点停车
        const station = sim.stations.find(s => s.name === trainCmd.waitAt)
        if (station && Math.abs(train.x - station.x) < 50) {
          train.speed = 0
        }
      } else {
        train.speed = trainCmd.targetSpeed
      }
    }
  })
}
```

### 阶段4：时间预测

新增`src/utils/time-calculator.ts`：

```typescript
import { TRACK_CONFIG } from '@/config/constants'

export function calculateETA(train: Train, targetX: number): number {
  const distanceKm = Math.abs(targetX - train.x) * TRACK_CONFIG.PIXEL_TO_KM
  const timeHours = distanceKm / train.speed
  return timeHours * 3600 // 转换为秒
}
```

---

## 验证计划

### 阶段1验证

1. 创建两辆列车：G101(A站→C站, 120km/h), K201(B站→C站, 80km/h)
2. 点击"请求调度规划"
3. 检查AI是否返回JSON格式的调度方案
4. 点击"一键应用"
5. 检查线路视图中信号机、道岔、列车速度是否按方案变化

### 阶段2验证

1. 创建两辆列车，路径会冲突
2. 检查系统是否检测到冲突
3. AI生成的方案是否考虑了冲突

### 阶段3验证

1. 创建快车和慢车
2. 检查AI是否让快车优先
3. 慢车是否正确停车等待

### 阶段4验证

1. 检查ETA计算是否准确
2. 时空轨迹冲突检测是否有效


---

## 关键文件清单

**阶段1需要操作的文件**：

新建：
1. `src/services/conflict-detector.ts`（约30行）
2. `src/services/dispatch-executor.ts`（约40行）

修改：
3. `src/services/ai.ts`（新增约60行）
4. `src/stores/ai.ts`（新增约40行）
5. `src/components/ai/AIChat.vue`（新增约80行）
6. `src/stores/sim.ts`（修改约10行）
7. `src/config/constants.ts`（新增约5行）

**总代码量**：约265行（阶段1）

---

## 风险与应对

| 风险 | 概率 | 影响 | 应对措施 |
|------|------|------|----------|
| AI返回格式不稳定 | 中 | 高 | 增强JSON提取逻辑，添加格式验证 |
| 冲突检测算法复杂 | 高 | 中 | 阶段1先让AI判断，阶段2再实现算法 |
| 时间不足 | 中 | 中 | 采用渐进式开发，确保阶段1完成 |
| B站位置调整影响现有逻辑 | 低 | 低 | 只改x坐标，不影响其他逻辑 |

---

## 时间估算

- 阶段1：8-10小时（2天）✅ 已完成
- 阶段2：4-6小时（1天）
- 阶段3：6-8小时（1.5天）
- 阶段4：4-6小时（1天，可选）

**总计**：22-30小时（4.5-6.5天）

建议优先完成阶段1-2，确保核心功能可演示。

---

## 实施状态

- ✅ 阶段1已完成（2026-03-27 Day 17）
- ⏳ 阶段2待开始
- ⏳ 阶段3待开始
- ⏳ 阶段4待开始（可选）
