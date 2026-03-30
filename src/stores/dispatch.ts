import { defineStore } from 'pinia'

export const useDispatchStore = defineStore('dispatch', {
  state: () => ({
    commands: [] as any[]
  }),
  actions: {
    addCommand(cmd: any) {
      this.commands.push(cmd)
    }
  }
})
