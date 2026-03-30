import { useSimStore } from '@/stores/sim'
import { ruleEngine } from './rule-engine'

export interface DispatchRule {
  id: string
  condition: {
    type: 'train_position'
    trainId: string
    operator: '>' | '<' | '>=' | '<='
    position: number
  }
  action: {
    type: 'switch' | 'signal' | 'train_speed'
    targetId: string
    value: any
  }
  executed: boolean
  description: string
}

export interface DispatchPlan {
  scenario?: string
  signals: Array<{ id: string; aspect: 'R' | 'Y' | 'G' }>
  switches: Array<{ id: string; position: 'normal' | 'reverse' }>
  trains: Array<{ id: string; targetSpeed: number; waitAt?: string }>
  rules?: DispatchRule[]
  description: string
}

export function executeDispatchPlan(plan: DispatchPlan): void {
  const sim = useSimStore()

  console.log('执行调度方案:', JSON.stringify(plan, null, 2))

  // 执行信号机控制
  plan.signals.forEach(sig => {
    console.log(`设置信号机 ${sig.id} 为 ${sig.aspect}`)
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
    }
  })

  // 设置时序规则
  if (plan.rules && plan.rules.length > 0) {
    ruleEngine.setRules(plan.rules)
  }
}
