import { defineStore } from 'pinia'

export const useTrainStore = defineStore('train', {
  state: () => ({
    trains: [] as any[]
  }),
  actions: {
    addTrain(train: any) {
      this.trains.push(train)
    }
  }
})
