import { defineStore } from 'pinia'
import type { Alert, AlertLevel, AlertType } from '@/types/railway'
import { ElNotification } from 'element-plus'

export const useAlertStore = defineStore('alert', {
  state: () => ({
    alerts: [] as Alert[],
    recentAlerts: new Set<string>() // 用于去重的集合
  }),

  getters: {
    dangerAlerts: (state) => state.alerts.filter(a => a.level === 'danger'),
    warningAlerts: (state) => state.alerts.filter(a => a.level === 'warning'),
    infoAlerts: (state) => state.alerts.filter(a => a.level === 'info')
  },

  actions: {
    addAlert(type: AlertType, level: AlertLevel, message: string, trainId?: string) {
      // 生成唯一标识（基于类型+消息内容，不包含时间戳）
      const key = `${type}-${message}`

      // 如果已经添加过相同的告警，跳过
      if (this.recentAlerts.has(key)) {
        return
      }

      // 添加到去重集合（永久保留，直到手动清除）
      this.recentAlerts.add(key)

      const alert: Alert = {
        id: `${Date.now()}-${Math.random()}`,
        type,
        level,
        message,
        timestamp: new Date(),
        trainId
      }
      this.alerts.unshift(alert)

      // 根据告警类型和级别显示不同样式的通知
      const notifType = level === 'danger' ? 'error' : level === 'warning' ? 'warning' : 'info'
      const titleMap = {
        danger: '🚨 危险告警',
        warning: '⚠️ 警告',
        info: 'ℹ️ 信息'
      }
      const durationMap = {
        danger: 5000,
        warning: 4000,
        info: 3000
      }

      ElNotification[notifType]({
        title: titleMap[level],
        message: message,
        duration: durationMap[level],
        position: 'top-right'
      })

      // 限制告警数量，最多保留100条
      if (this.alerts.length > 100) {
        this.alerts = this.alerts.slice(0, 100)
      }
    },

    clearAlerts() {
      this.alerts = []
      this.recentAlerts.clear()
    },

    getAlertsByLevel(level: AlertLevel) {
      return this.alerts.filter(a => a.level === level)
    }
  }
})
