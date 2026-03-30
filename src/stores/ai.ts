import { defineStore } from 'pinia'
import { useSimStore } from './sim'
import { detectConflicts } from '@/services/conflict-detector'
import { generateDispatchPlan } from '@/services/ai'
import { executeDispatchPlan, type DispatchPlan } from '@/services/dispatch-executor'
import { ruleEngine } from '@/services/rule-engine'

export type AIMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export const useAIStore = defineStore('ai', {
  state: () => ({
    messages: [] as AIMessage[],
    isThinking: false,
    currentDispatchPlan: null as DispatchPlan | null,
    isGeneratingPlan: false
  }),

  actions: {
    addMessage(role: 'user' | 'assistant', content: string) {
      this.messages.push({
        id: `msg_${Date.now()}`,
        role,
        content,
        timestamp: new Date()
      })
    },

    clearMessages() {
      this.messages = []
    },

    async generateDispatchPlan() {
      this.isGeneratingPlan = true
      try {
        const sim = useSimStore()
        const snapshot = sim.getSystemSnapshot()
        const conflicts = detectConflicts(sim.trains, sim.blocks, sim.switches)

        const plan = await generateDispatchPlan(snapshot, conflicts)
        this.currentDispatchPlan = plan

        this.addMessage('assistant', `已生成调度方案：${plan.description}`)
        return plan
      } catch (error: any) {
        this.addMessage('assistant', `生成调度方案失败：${error.message}`)
        throw error
      } finally {
        this.isGeneratingPlan = false
      }
    },

    executeCurrentPlan() {
      if (!this.currentDispatchPlan) {
        throw new Error('没有可执行的调度方案')
      }
      ruleEngine.clearRules()
      executeDispatchPlan(this.currentDispatchPlan)
      this.addMessage('assistant', '调度方案已应用到线路视图')
    }
  }
})
