<template>
  <div style="height: 100%; display: flex; flex-direction: column; background: var(--el-bg-color)">
    <!-- 消息列表 -->
    <div ref="messagesRef" style="flex: 1; overflow-y: auto; padding: 16px">
      <div v-if="aiStore.messages.length === 0" style="text-align: center; padding: 60px 20px; color: #909399">
        <div style="font-size: 48px; margin-bottom: 16px">🚄</div>
        <div style="font-size: 16px; margin-bottom: 8px">智能列车调度助手</div>
        <div style="font-size: 14px">{{ currentPrompt }}</div>
      </div>
      <div v-for="msg in aiStore.messages" :key="msg.id" style="margin-bottom: 16px">
        <div :style="{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }">
          <div :style="{
            maxWidth: '70%',
            padding: '10px 14px',
            borderRadius: '8px',
            background: msg.role === 'user' ? '#409EFF' : '#f4f4f5',
            color: msg.role === 'user' ? '#fff' : '#333'
          }" :class="msg.role === 'assistant' ? 'markdown-content' : ''">
            <div v-if="msg.role === 'assistant'" v-html="parseMarkdown(msg.content)"></div>
            <div v-else>{{ msg.content }}</div>
          </div>
        </div>
      </div>
      <div v-if="aiStore.isThinking" style="display: flex">
        <div style="padding: 10px 14px; background: #f4f4f5; border-radius: 8px; color: #909399">
          AI 正在思考...
        </div>
      </div>
    </div>

    <!-- 调度方案卡片 -->
    <div v-if="aiStore.currentDispatchPlan" style="padding: 0 16px 12px">
      <el-card>
        <template #header>
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span>🚦 调度方案</span>
            <div style="display: flex; gap: 8px">
              <el-button type="success" size="small" @click="handleExecutePlan">一键应用</el-button>
              <el-button size="small" @click="aiStore.currentDispatchPlan = null">关闭</el-button>
            </div>
          </div>
        </template>
        <div style="font-size: 14px">
          <p style="margin: 0 0 12px"><strong>方案说明：</strong>{{ aiStore.currentDispatchPlan.description }}</p>
          <el-divider style="margin: 12px 0" />
          <div v-if="aiStore.currentDispatchPlan.signals.length > 0" style="margin-bottom: 12px">
            <p style="margin: 0 0 8px"><strong>信号机控制：</strong></p>
            <el-tag v-for="sig in aiStore.currentDispatchPlan.signals" :key="sig.id"
              :type="sig.aspect === 'G' ? 'success' : sig.aspect === 'Y' ? 'warning' : 'danger'"
              style="margin-right: 8px; margin-bottom: 4px">
              {{ sig.id }}: {{ sig.aspect === 'G' ? '绿灯' : sig.aspect === 'Y' ? '黄灯' : '红灯' }}
            </el-tag>
          </div>
          <div v-if="aiStore.currentDispatchPlan.switches.length > 0" style="margin-bottom: 12px">
            <p style="margin: 0 0 8px"><strong>道岔控制：</strong></p>
            <el-tag v-for="sw in aiStore.currentDispatchPlan.switches" :key="sw.id" type="info"
              style="margin-right: 8px; margin-bottom: 4px">
              {{ sw.id }}: {{ sw.position === 'normal' ? '定位' : '反位' }}
            </el-tag>
          </div>
          <div v-if="aiStore.currentDispatchPlan.trains.length > 0">
            <p style="margin: 0 0 8px"><strong>列车控制：</strong></p>
            <el-tag v-for="train in aiStore.currentDispatchPlan.trains" :key="train.id"
              :type="train.targetSpeed === 0 ? 'danger' : 'primary'"
              style="margin-right: 8px; margin-bottom: 4px">
              {{ train.id }}: {{ train.targetSpeed }}km/h{{ train.waitAt ? ` (${train.waitAt}等待)` : '' }}
            </el-tag>
          </div>
          <div v-if="sim.trains.length > 0" style="margin-top: 12px">
            <p style="margin: 0 0 8px"><strong>路线规划：</strong></p>
            <el-tag v-for="train in sim.trains" :key="train.id" type="warning"
              style="margin-right: 8px; margin-bottom: 4px">
              {{ generateRoutePlan(train.id) }}
            </el-tag>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 输入框 -->
    <div style="border-top: 1px solid var(--el-border-color); padding: 12px">
      <el-input
        v-model="inputText"
        type="textarea"
        :rows="3"
        placeholder="请描述您的调度需求或遇到的问题..."
        @keydown.enter.ctrl="sendMessage"
      />
      <div style="margin-top: 8px; display: flex; justify-content: space-between; align-items: center">
        <div style="display: flex; gap: 6px; flex-wrap: wrap">
          <el-button size="small" type="primary" :loading="aiStore.isGeneratingPlan" @click="handleGeneratePlan">🚦 请求调度规划</el-button>
          <el-button size="small" @click="requestDispatchAdvice">📊 调度建议</el-button>
          <el-button size="small" @click="requestTrainStatus">🚄 列车状态</el-button>
          <el-button size="small" @click="requestSignalStatus">🚦 信号状态</el-button>
          <el-button size="small" @click="requestConflictCheck">⚠️ 冲突检测</el-button>
          <el-button size="small" @click="requestEfficiencyOptimization">⚡ 效率优化</el-button>
        </div>
        <el-button type="primary" size="small" :disabled="!inputText.trim() || aiStore.isThinking" @click="sendMessage">
          发送 (Ctrl+Enter)
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useAIStore } from '@/stores/ai'
import { useSimStore } from '@/stores/sim'
import { callDeepSeek, formatSystemState } from '@/services/ai'
import { UI_CONFIG, AI_PROMPTS } from '@/config/constants'
import { ElMessage } from 'element-plus'
import { marked } from 'marked'

// 配置marked
marked.setOptions({
  breaks: true,
  gfm: true
})

const aiStore = useAIStore()
const sim = useSimStore()
const inputText = ref('')
const messagesRef = ref<HTMLElement>()

const prompts = [
  '您是否需要调度规划建议？',
  '我能为您提供什么帮助？',
  '需要分析当前线路运行状态吗？',
  '让我协助您优化列车调度方案'
]
const currentPrompt = ref('')
const fullPrompt = ref(prompts[0])
let typeInterval: number | null = null
let currentIndex = 0
let charIndex = 0
let isTyping = true

function typeWriter() {
  if (isTyping) {
    if (charIndex < fullPrompt.value.length) {
      currentPrompt.value = fullPrompt.value.substring(0, charIndex + 1)
      charIndex++
    } else {
      isTyping = false
      if (typeInterval) clearInterval(typeInterval)
      setTimeout(() => {
        typeInterval = window.setInterval(typeWriter, 50)
      }, 3000)
    }
  } else {
    if (charIndex > 0) {
      currentPrompt.value = fullPrompt.value.substring(0, charIndex - 1)
      charIndex--
    } else {
      if (typeInterval) clearInterval(typeInterval)
      currentIndex = (currentIndex + 1) % prompts.length
      fullPrompt.value = prompts[currentIndex]
      isTyping = true
      typeInterval = window.setInterval(typeWriter, 100)
    }
  }
}

onMounted(() => {
  typeInterval = window.setInterval(typeWriter, 100)
})

onUnmounted(() => {
  if (typeInterval) clearInterval(typeInterval)
})

function generateRoutePlan(trainId: string): string {
  const train = sim.trains.find(t => t.id === trainId)
  if (!train) return `${trainId}: 未找到列车`

  const plan = aiStore.currentDispatchPlan
  if (!plan) return ''

  const parts = [trainId, train.startStation]

  // 检查初始道岔设置
  if (plan.switches && plan.switches.length > 0) {
    plan.switches.forEach(sw => {
      const pos = sw.position === 'reverse' ? '反位' : '定位'
      parts.push(`${sw.id}${pos}`)
    })
  }

  // 检查道岔规则（会覆盖初始设置）
  if (plan.rules && plan.rules.length > 0) {
    plan.rules.forEach(rule => {
      if (rule.condition.trainId === trainId && rule.action.type === 'switch') {
        const sw = rule.action.targetId
        const pos = rule.action.value === 'reverse' ? '反位' : '定位'
        // 替换已有的道岔设置
        const idx = parts.findIndex(p => p.startsWith(sw))
        if (idx > 0) {
          parts[idx] = `${sw}${pos}`
        } else {
          parts.push(`${sw}${pos}`)
        }
      }
    })
  }

  parts.push(train.endStation)
  return parts.join(' → ')
}

function parseMarkdown(content: string): string {
  return marked.parse(content) as string
}

function addQuickQuestion(text: string) {
  inputText.value = text
}

function requestDispatchAdvice() {
  inputText.value = '请根据当前状态给出调度建议'
}

function requestTrainStatus() {
  inputText.value = '请分析当前列车运行情况'
}

function requestSignalStatus() {
  inputText.value = '请分析当前信号机状态'
}

function requestConflictCheck() {
  inputText.value = '请检测是否存在列车冲突风险'
}

function requestEfficiencyOptimization() {
  inputText.value = '请提出效率优化建议'
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text) return

  // 自动抓取当前系统状态
  const snapshot = sim.getSystemSnapshot()
  const stateText = formatSystemState(snapshot)

  aiStore.addMessage('user', text)
  inputText.value = ''
  await nextTick()
  scrollToBottom()

  // 调用 AI API
  aiStore.isThinking = true
  try {
    const response = await callDeepSeek(text, AI_PROMPTS.DISPATCHER_SYSTEM, stateText)
    aiStore.addMessage('assistant', response)
  } catch (error: any) {
    let errorMsg = '抱歉，AI 服务暂时不可用。'
    if (error.message.includes('API Key')) {
      errorMsg = '❌ 未配置 API Key，请在 .env.local 中设置 VITE_DEEPSEEK_API_KEY'
    } else if (error.message.includes('401')) {
      errorMsg = '❌ API Key 无效，请检查配置'
    } else if (error.message.includes('429')) {
      errorMsg = '❌ API 调用频率超限，请稍后再试'
    } else if (error.message.includes('网络')) {
      errorMsg = '❌ 网络连接失败，请检查网络'
    }

    aiStore.addMessage('assistant', errorMsg)
  } finally {
    aiStore.isThinking = false
    nextTick(() => scrollToBottom())
  }
}

function scrollToBottom() {
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  }
}

async function handleGeneratePlan() {
  try {
    await aiStore.generateDispatchPlan()
    ElMessage.success('调度方案生成成功')
  } catch (error: any) {
    ElMessage.error(error.message)
  }
}

function handleExecutePlan() {
  try {
    aiStore.executeCurrentPlan()
    ElMessage.success('调度方案已应用')
  } catch (error: any) {
    ElMessage.error(error.message)
  }
}
</script>

<style scoped>
.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3) {
  margin: 12px 0 8px;
  font-weight: 600;
}

.markdown-content :deep(h1) { font-size: 18px; }
.markdown-content :deep(h2) { font-size: 16px; }
.markdown-content :deep(h3) { font-size: 14px; }

.markdown-content :deep(p) {
  margin: 8px 0;
  line-height: 1.6;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 8px 0;
  padding-left: 20px;
}

.markdown-content :deep(li) {
  margin: 4px 0;
}

.markdown-content :deep(code) {
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  font-size: 13px;
}

.markdown-content :deep(pre) {
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 8px 0;
}

.markdown-content :deep(pre code) {
  background: none;
  padding: 0;
}

.markdown-content :deep(strong) {
  font-weight: 600;
}

.markdown-content :deep(blockquote) {
  border-left: 3px solid #ddd;
  padding-left: 12px;
  margin: 8px 0;
  color: #666;
}
</style>
