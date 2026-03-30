import type { DispatchRule } from './dispatch-executor'
import { useSimStore } from '@/stores/sim'

export class RuleEngine {
  private rules: DispatchRule[] = []

  setRules(rules: DispatchRule[]) {
    this.rules = rules.map(r => ({ ...r, executed: false }))
    console.log('规则引擎加载规则:', this.rules.length, '条')
    this.rules.forEach(r => console.log(`  规则: ${r.description}`))
  }

  checkAndExecute() {
    const sim = useSimStore()

    this.rules.forEach(rule => {
      if (rule.executed) return

      const conditionMet = this.checkCondition(rule.condition, sim)

      if (rule.condition.type === 'train_position') {
        const train = sim.trains.find((t: any) => t.id === rule.condition.trainId)
        if (train) {
          console.log(`检查规则: ${rule.description}, 列车${train.id}位置=${train.x}, 条件=${rule.condition.operator}${rule.condition.position}, 满足=${conditionMet}`)
        }
      }

      if (conditionMet) {
        this.executeAction(rule.action, sim)
        rule.executed = true
        console.log(`✅ 规则已执行: ${rule.description}`)
      }
    })
  }

  private checkCondition(condition: any, sim: any): boolean {
    if (condition.type === 'train_position') {
      const train = sim.trains.find((t: any) => t.id === condition.trainId)
      if (!train) return false

      switch (condition.operator) {
        case '>': return train.x > condition.position
        case '<': return train.x < condition.position
        case '>=': return train.x >= condition.position
        case '<=': return train.x <= condition.position
        default: return false
      }
    }
    return false
  }

  private executeAction(action: any, sim: any) {
    console.log(`执行规则动作: ${action.type} ${action.targetId} = ${action.value}`)
    switch (action.type) {
      case 'switch':
        sim.setSwitchPosition(action.targetId, action.value)
        break
      case 'signal':
        sim.setSignalAspect(action.targetId, action.value)
        break
      case 'train_speed':
        const train = sim.trains.find((t: any) => t.id === action.targetId)
        if (train) train.speed = action.value
        break
    }
  }

  clearRules() {
    this.rules = []
  }
}

export const ruleEngine = new RuleEngine()
