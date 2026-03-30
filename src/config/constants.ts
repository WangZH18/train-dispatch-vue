// 系统配置常量

// AI 服务配置
export const AI_CONFIG = {
  MAX_RETRIES: 3,
  RETRY_DELAY_BASE: 1000, // ms
  MAX_TOKENS: 1024,
  TEMPERATURE: 0.7
}

// 列车运行参数
export const TRAIN_CONFIG = {
  MAX_SPEED: 120, // km/h
  MIN_SPEED: 0,
  DEFAULT_ACCELERATION: 0.5, // m/s²
  DEFAULT_DECELERATION: 1.0, // m/s²
  SAFE_DISTANCE: 200, // m
  STOP_DISTANCE_BEFORE_RED: 50 // m
}

// 信号机配置
export const SIGNAL_CONFIG = {
  PREVIEW_DISTANCE: 800, // m (预告信号距离)
  YELLOW_LIGHT_DISTANCE: 400 // m (黄灯减速距离)
}

// 股道配置
export const TRACK_CONFIG = {
  ARRIVAL_DEPARTURE_LENGTH: 850, // m (到发线长度)
  MAIN_LINE_LENGTH: 1050, // m (正线长度)
  FREIGHT_LINE_LENGTH: 650, // m (货运线长度)
  STANDBY_LINE_LENGTH: 450, // m (机待线长度)
  PIXEL_TO_KM: 0.01, // 1像素 = 0.01km = 10米
  KM_TO_PIXEL: 100  // 1km = 100像素
}

// UI 配置
export const UI_CONFIG = {
  MESSAGE_MAX_WIDTH: 70, // % (聊天消息最大宽度)
  RECOMMENDATION_PREVIEW_LENGTH: 100, // 字符 (推荐卡片预览长度)
  AUTO_SCROLL_DELAY: 100 // ms (自动滚动延迟)
}

// AI Prompts
export const AI_PROMPTS = {
  DISPATCHER_SYSTEM: `你是一名经验丰富的铁路调度员，负责6股道普速铁路站的列车调度指挥。

核心职责：
1. 安全第一：识别列车冲突、信号冲突、超速等安全隐患
2. 效率优化：减少列车等待时间，提高股道利用率
3. 联锁检查：确保道岔位置、信号显示、闭塞区间符合规范
4. 应急处理：针对晚点、故障等异常情况提供应对方案

回答格式：
- 先分析当前状态（列车位置、速度、信号状态）
- 识别问题（如有）
- 给出具体建议（如"建议G101减速至60km/h"、"开放S1信号机"）
- 说明理由

回答风格：简洁专业，避免冗长解释`
}
