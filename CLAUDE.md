# 列车调度仿真系统（AI增强版）

## 项目概述

这是一个基于Vue 3的列车调度仿真可视化系统，集成AI智能调度助手功能。

**项目类型**：毕业设计/课程项目
**截止日期**：2026年4月14日
**开发周期**：20天

## 核心功能

1. **4站线路仿真**：A-B-C-D站布局，主线+支线结构
2. **实时可视化**：SVG渲染线路、列车、信号机状态
3. **AI调度助手**：使用DeepSeek API提供智能调度建议
4. **4个专业视图+AI侧边栏**：线路视图（含AI助手）、设备控制、列车管理、运行图

## 技术栈

- **前端框架**：Vue 3 + TypeScript + Vite
- **UI库**：Element Plus
- **状态管理**：Pinia
- **可视化**：SVG + ECharts
- **AI集成**：DeepSeek API

## 项目结构

```
src/
├── components/
│   ├── ai/            # AI助手组件
│   └── alert/         # 告警组件
├── stores/
│   ├── sim.ts         # 核心仿真引擎（业务逻辑）
│   ├── alert.ts       # 告警系统
│   └── ai.ts          # AI助手状态与调度方案管理
├── services/
│   ├── ai.ts          # DeepSeek API调用与调度方案生成
│   ├── conflict-detector.ts  # 冲突检测（闭塞冲突/间距过近/道岔冲突）
│   ├── dispatch-executor.ts  # 调度方案执行引擎
│   └── rule-engine.ts # 时序规则引擎
├── config/
│   ├── constants.ts   # 系统配置常量（AI参数、UI参数）
│   └── railway-data.ts # 线路配置数据（站点、闭塞区间、信号机、道岔）
├── types/
│   └── railway.ts     # 核心类型定义（Train、Signal、Switch等）
└── views/             # 页面视图（LineView、TrainView、TimetableView等）
```

## 开发流程

### 启动项目
```bash
npm install
npm run dev
```

### 环境配置
复制 `.env.example` 为 `.env.local`，配置DeepSeek API Key：
```
VITE_DEEPSEEK_API_KEY=your_api_key_here
```

## 开发规范

### 每日开发流程

1. **开始前**：查看 `PROGRESS.md` 了解当前进度
2. **开发中**：参考 `PROJECT_PLAN.md` 查看详细计划
3. **结束时**：**必须**向用户询问是否检查今天的架构和代码
4. **代码审查**：使用 `code-reviewer` subagent进行自动化检查
5. **提交前**：更新 `PROGRESS.md` 记录今日进度

### 代码审查

使用专用subagent进行代码审查：
```
请使用code-reviewer检查今天的代码
```

审查内容包括：
- 架构设计合理性
- TypeScript类型安全
- 代码质量和规范
- 编译错误检查

### 代码规范

- 使用TypeScript严格模式
- 组件保持精简（<200行）
- 优先复用现有代码
- 遵循Vue 3 Composition API

### 优先级

**P0（必须完成）**：
- 4站线路布局（A-B-C-D站，主线+支线）
- 列车运行仿真
- 信号联锁逻辑
- AI调度助手核心功能
- 4个标签页基础功能 + AI侧边栏

**P1（重要但可简化）**：
- AI对话式交互
- 运行图拖拽调整
- 信号统计图表

## 重要文档

- `PROJECT_PLAN.md` - 完整实施计划（20天路线图）
- `PROGRESS.md` - 进度跟踪和对话记录
- `CLAUDE.md` - 本文件（项目说明）

## 当前状态

查看 `PROGRESS.md` 获取最新进度。

## 风险管理

1. **API调用失败**：准备Mock AI模式
2. **时间不足**：严格按P0优先级开发
3. **性能问题**：限制列车数量，优化渲染

## 联系方式

遇到问题时：
1. 检查 `PROGRESS.md` 的问题记录
2. 参考 `PROJECT_PLAN.md` 的解决方案
3. 查看现有代码的实现模式
