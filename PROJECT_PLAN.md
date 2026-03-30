# 列车调度仿真系统重构与AI集成计划

> **注意**：本文档为项目初期规划文档，描述了原始设计方案。实际实现过程中根据开发进度和需求变化进行了调整，最终实现与本计划有所不同。实际项目结构和功能请参考 README.md 和 PROGRESS.md。

## 项目背景

### 现状分析
- **现有项目**：E:\基于trae的文件夹\train-dispatch-vue
- **技术栈**：Vue 3 + TypeScript + Vite + Element Plus + Pinia
- **现有功能**：4站布局(A-B-C-D)、SVG线路图、信号联锁、列车运动仿真、ECharts运行图
- **核心问题**：
  - LineView.vue 过大（1006行），需要拆分
  - sim.ts 混合所有业务逻辑（495行）
  - 硬编码的4站布局，难以扩展
  - 缺少AI调度功能

### 项目目标
- **定位**：毕业设计/课程项目
- **截止日期**：2026年4月14日（20天开发周期）
- **核心需求**：
  1. 实现4站线路布局（A-B-C-D站，主线+支线结构）
  2. 标签页切换式界面（4个视图+AI侧边栏）
  3. 集成DeepSeek API实现AI智能调度助手
  4. 重点：AI功能完整性 + 仿真真实性 + 视觉效果和交互

---

## 一、架构设计与代码重构

### 1.1 保留部分
- ✅ 项目配置：package.json, tsconfig.json, vite.config.ts
- ✅ 路由框架：src/router/index.ts
- ✅ 数据类型定义：Station, Train, Signal, Block 等
- ✅ 核心算法：列车运动学、信号联锁逻辑（需重构但保留思路）
- ✅ ECharts运行图：src/views/TimetableView.vue

### 1.2 重构部分
- 🔄 **LineView.vue**（1006行）→ 拆分为5个子组件
- 🔄 **sim.ts**（495行）→ 拆分为4个专用stores
- 🔄 **Dashboard.vue** → 改造为标签页布局

### 1.3 新增部分
- ✨ AI调度模块（stores/ai.ts, services/claude.ts）
- ✨ 普速站配置系统（config/standard-station.ts）
- ✨ 3个新视图：SignalView, TrainView, AIAssistant

### 1.4 优化后的目录结构

```
src/
├── components/
│   ├── line/                    # 线路视图组件
│   │   ├── TrackCanvas.vue      # SVG轨道渲染（200行）
│   │   ├── TrainMarker.vue      # 列车标记（80行）
│   │   ├── SignalMarker.vue     # 信号机标记（100行）
│   │   ├── BlockSection.vue     # 闭塞区间（120行）
│   │   └── SwitchMarker.vue     # 道岔标记（80行）
│   ├── signal/                  # 信号控制组件
│   │   ├── SignalPanel.vue      # 信号控制面板（150行）
│   │   └── SignalStats.vue      # 信号统计（100行）
│   ├── train/                   # 列车管理组件
│   │   ├── TrainList.vue        # 列车列表（120行）
│   │   └── TrainControl.vue     # 列车控制（100行）
│   └── ai/                      # AI助手组件
│       ├── AIChat.vue           # AI对话界面（200行）
│       └── AIRecommendation.vue # AI推荐卡片（80行）
├── stores/
│   ├── railway.ts               # 线路配置store（站场、轨道、信号机）
│   ├── train.ts                 # 列车状态store（位置、速度、时刻表）
│   ├── dispatch.ts              # 调度指令store（历史、执行）
│   └── ai.ts                    # AI助手store（对话、推荐）
├── services/
│   ├── claude.ts                # Claude API封装
│   ├── simulation.ts            # 仿真引擎（列车运动、信号联锁）
│   └── railway-config.ts        # 普速站配置生成器
├── types/
│   └── railway.ts               # TypeScript类型定义
├── views/
│   ├── Dashboard.vue            # 主布局（标签页）
│   ├── LineView.vue             # 线路视图（150行）
│   ├── SignalView.vue           # 信号控制视图（新增）
│   ├── TrainView.vue            # 列车管理视图（新增）
│   ├── TimetableView.vue        # 运行图视图（保留）
│   └── AIAssistant.vue          # AI助手视图（新增）
├── config/
│   └── standard-station.ts      # 标准普速站配置
└── utils/
    └── event-bus.ts             # 事件总线
```

---

## 二、线路设计

### 2.1 实际布局（4站主线+支线）

```
A站 -------- B站 -------- C站
              |
              | (支线)
              |
             D站
```

**主线**：A站 → B站 → C站（贯通主线）
**支线**：B站 → D站（"\__/"形状连接到主线中部）
**上方支线**：B站上方支路 → C站

### 2.2 道岔配置（3组）

- **SW_AB**（B站）：主线 ↔ 上方支线（9号道岔）
- **SW_BC**（B-C间）：主线道岔（9号道岔）
- **SW_AD**（A-B间）：主线 ↔ 下方支线到D站（12号道岔）

### 2.3 信号机配置（9架）

**主线信号机**：
- S_A1、S_A2（A站区域）
- S_B1、S_B2（B站区域）
- S_C1（C站）
- S_SW_AD（道岔SW_AD处）
- S_BRANCH_END（支路末尾）

**支线信号机**：
- S_D1（D站支线）
- S_UP2（上方支线）

---

## 三、AI调度助手设计

### 3.1 技术方案

**选择**：前端直接调用DeepSeek API

**实现**：
- 使用 fetch API 直接调用
- API Key通过环境变量配置（`.env.local`）
- 模型：`deepseek-chat`
- API地址：`https://api.deepseek.com/v1/chat/completions`

### 3.2 核心功能

1. **智能调度建议**：自动读取当前线路和列车状态，推荐最优调度指令
2. **冲突预警**：识别潜在的列车冲突、信号冲突
3. **晚点优化**：提供减少晚点的调度方案
4. **对话式交互**：用户可以自然语言询问调度问题
5. **推荐执行**：AI推荐可直接执行（减速/加速/信号控制）

---

## 四、标签页功能设计

### 4.1 四个标签页+AI侧边栏

1. **线路视图**（LineView）：实时显示线路布局、列车位置、信号状态、道岔位置，右侧集成AI助手侧边栏（可折叠）
2. **信号控制**（SignalView）：集中控制所有信号机、统计信号状态、批量操作
3. **列车管理**（TrainView）：动态创建/删除列车、控制列车运行、批量操作
4. **运行图**（TimetableView）：显示列车时空运行图

---

## 五、开发计划（20天排期）

### 阶段1：基础重构（第1-5天）

**任务**：
- [ ] Day 1-2：拆分LineView.vue为5个子组件
- [ ] Day 2-3：拆分sim.ts为4个stores（railway, train, dispatch, ai）
- [ ] Day 3-4：实现普速站配置系统（standard-station.ts）
- [ ] Day 4-5：改造Dashboard为标签页布局
- [ ] Day 5：测试基础架构

### 阶段2：AI功能开发（第6-10天）

**任务**：
- [ ] Day 6：集成DeepSeek API，实现ai.ts服务
- [ ] Day 7：实现ai.ts store
- [ ] Day 7-8：开发AIChat.vue对话界面
- [ ] Day 8-9：开发AIRecommendation.vue推荐卡片
- [ ] Day 9-10：设计Prompt，调试AI响应质量
- [ ] Day 10：实现AI推荐执行逻辑（减速/加速/信号控制）

### 阶段3：视图完善（第11-15天）

**任务**：
- [ ] Day 11-12：开发SignalView
- [ ] Day 12-13：开发TrainView
- [ ] Day 13-14：优化LineView交互
- [ ] Day 14-15：增强TimetableView
- [ ] Day 15：实现标签页间数据同步

### 阶段4：优化与测试（第16-18天）

**任务**：
- [ ] Day 16：性能优化
- [ ] Day 16-17：UI美化
- [ ] Day 17：完善错误处理
- [ ] Day 18：全流程测试

### 阶段5：文档与交付（第19-20天）

**任务**：
- [ ] Day 19：编写文档、录制演示视频
- [ ] Day 20：准备答辩PPT、最终检查

---

## 六、优先级与风险管理

### 功能优先级

**P0（必须完成）**：
- ✅ 4站线路布局（A-B-C-D站，主线+支线）
- ✅ 列车运行仿真
- ✅ 信号联锁逻辑
- ✅ AI调度助手（核心功能）
- ✅ 4个标签页基础功能+AI侧边栏

**P1（重要但可简化）**：
- 🔸 AI对话式交互
- 🔸 运行图拖拽调整
- 🔸 信号统计图表

### 风险点与应对

**风险1：DeepSeek API调用失败**
- 应对：实现Mock AI模式、添加重试机制（已实现3次重试）

**风险2：时间不足**
- 应对：严格按优先级开发，准备功能降级方案

**风险3：性能问题**
- 应对：限制列车数量、优化渲染频率

---

## 七、关键技术点

### 7.1 列车运动仿真
基于物理的运动学模型，考虑加速度、阻力、信号限速

### 7.2 信号联锁检查
检查闭塞区间、道岔位置、敌对进路

### 7.3 AI Prompt工程
提供完整上下文、明确输出格式、强调安全性

---

## 八、验证计划

### 功能测试场景

1. **基本运行**：2辆列车正常运行
2. **冲突处理**：AI识别并解决冲突
3. **晚点优化**：AI推荐减少晚点
4. **标签页联动**：操作实时同步

### 性能指标

- 列车渲染帧率：≥30fps
- AI响应时间：≤5秒
- 状态更新延迟：≤100ms

---

## 九、阶段4：专业化改造（Day 15+）

### 9.1 改造背景

**发现的三大缺陷**：
1. **前端可视化不专业**：界面幼稚，使用简单矩形表示列车、单色圆圈表示信号机，缺乏专业铁路调度系统的视觉特征
2. **列车管理不合理**：列车硬编码初始化，无法通过管理界面动态创建
3. **AI逻辑低效**：需要用户手动输入系统状态，而非自动读取

### 9.2 改造目标

参考真实CTC/TDCS系统和开源项目（OpenRails、OSRD），实现：
- 专业的深色主题界面
- 真实感的信号机、列车、道岔可视化
- 动态列车创建管理系统
- 智能的AI状态自动读取

### 9.3 实施计划

**阶段一：前端专业化（P0）**
- ✅ 创建CTC视觉规范配置（visual-theme.ts）
- ✅ 信号机专业化：支柱+主灯位+灯罩+标签+手动指示器
- ✅ 列车图标专业化：类型颜色+车头指示+速度显示
- ✅ 深色主题应用：深色背景+网格+专业配色

**阶段二：列车动态创建（P0）**
- Store扩展：createTrain/removeTrain actions
- TrainView改造：创建表单+删除功能
- 初始列车：保留1-2辆示例

**阶段三：AI智能状态读取（P0）**
- systemSnapshot getter：自动获取系统状态
- formatSystemState函数：格式化状态文本
- AIChat改造：使用systemSnapshot替代手动拼接

---

## 十、交付清单

- ✅ 完整源代码
- ✅ README.md
- ✅ 技术文档
- ✅ 演示视频
- ✅ 答辩PPT
