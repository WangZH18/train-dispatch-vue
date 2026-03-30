import { AI_CONFIG } from '@/config/constants'

// AI服务 - 调用DeepSeek API
export async function callDeepSeek(
  prompt: string,
  systemPrompt: string,
  contextData?: string,
  retries = AI_CONFIG.MAX_RETRIES
): Promise<string> {
  const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY
  const apiUrl = import.meta.env.VITE_DEEPSEEK_API_URL || 'https://api.deepseek.com/v1/chat/completions'

  if (!apiKey) {
    throw new Error('未配置 API Key，请在 .env.local 中设置 VITE_DEEPSEEK_API_KEY')
  }

  // 如果有contextData，附加到system prompt
  const finalSystemPrompt = contextData
    ? `${systemPrompt}\n\n【当前系统状态】\n${contextData}`
    : systemPrompt

  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: finalSystemPrompt },
            { role: 'user', content: prompt }
          ],
          temperature: AI_CONFIG.TEMPERATURE,
          max_tokens: AI_CONFIG.MAX_TOKENS
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        if (response.status === 401) {
          throw new Error('API Key 无效或已过期')
        } else if (response.status === 429) {
          throw new Error('API 调用频率超限，请稍后再试')
        } else if (response.status >= 500) {
          throw new Error('AI 服务暂时不可用，请稍后再试')
        }
        throw new Error(`API调用失败: ${response.status} ${errorText}`)
      }

      const data = await response.json()
      return data.choices[0].message.content
    } catch (error: any) {
      if (i === retries - 1) {
        if (error.message.includes('Failed to fetch')) {
          throw new Error('网络连接失败，请检查网络设置')
        }
        throw error
      }
      await new Promise(r => setTimeout(r, AI_CONFIG.RETRY_DELAY_BASE * (i + 1)))
    }
  }

  throw new Error('所有重试均失败')
}

export function formatSystemState(snapshot: any): string {
  const { trains, signals, blocks, switches, statistics } = snapshot

  return `【系统状态快照】时间：${new Date().toLocaleTimeString()}

【列车状态】共 ${statistics.totalTrains} 辆
${trains.map((t: any) =>
  `  ${t.id}: 位置${t.position}m, 当前速度${t.speed}km/h, 目标速度${t.targetSpeed}km/h, ${t.startStation}→${t.endStation}, 轨道${t.track}`
).join('\n') || '  无列车'}

【信号机状态】${statistics.redSignals}/${signals.length} 红灯
${signals.map((s: any) => `  ${s.id}: ${s.aspect}${s.manual ? '(手动)' : ''}`).join(', ')}

【闭塞区间】${statistics.occupiedBlocks}/${statistics.totalBlocks} 占用
${blocks.filter((b: any) => b.occupied).map((b: any) => b.id).join(', ') || '无占用'}

【道岔状态】
${switches.map((sw: any) => `  ${sw.id}: ${sw.position}`).join('\n')}

【统计】平均速度 ${statistics.averageSpeed}km/h`
}

export async function generateDispatchPlan(
  systemSnapshot: any,
  conflicts: any[]
): Promise<any> {
  const prompt = `【调度任务】
请分析以下铁路系统状态，识别调度场景，并生成相应的调度方案。

**重要提示**：
1. 场景识别应基于列车的**目标速度(targetSpeed)**和**起终点站**，而非当前速度
2. 列车刚创建时速度为0是正常的，不代表需要等待
3. 如果两列车起点不同、终点相同、目标速度差>50km/h，应识别为越行场景

【系统状态】
${formatSystemState(systemSnapshot)}

【线路设备】
- 信号机：S_A1, S_A2, S_B1, S_B2, S_C1, S_SW_AD, S_D1, S_BRANCH_END, S_UP2
- 道岔：SW_AB(x=781, 定位=主线, 反位=上支线), SW_AD(x=404, 定位=主线, 反位=下支线)
- 车站：A站(x=100), B站(x=650), C站(x=1420), D站(x=920)
- 始发站信号机对应关系：
  - A站始发 → 开放S_A1信号机
  - B站始发 → 开放S_B1信号机
  - D站始发 → 开放S_BRANCH_END信号机

【场景识别与调度策略】

**场景1：双站快慢车越行**
- 识别条件：两列车、不同起点站、相同终点站C站、速度差>50km/h
- 调度策略：
  1. signals必须包含：所有始发站信号机设为绿灯（如S_A1、S_B1）
  2. switches初始：SW_AB设为定位（主线）
  3. 慢车走主线
  4. rules规则：当慢车x>800时，切换SW_AB到反位
  5. 快车走上支线越行
- 示例：A站120km/h快车 + B站30km/h慢车 → C站
  输出signals: [{"id":"S_A1","aspect":"G"}, {"id":"S_B1","aspect":"G"}]

**场景2：三车多支线越行（D站慢车初站停靠阻塞主线）**
- 识别条件：三列车、D站慢车有初站停靠时间、其他车从A站或B站始发、终点都是C站
- 调度策略（静态方案，无需时序规则）：
  1. signals必须包含：S_A1、S_B1、S_BRANCH_END全部设为绿灯
  2. 慢车（D站）：走主线（SW_AD定位）
  3. 匀速车（B站）：SW_AB反位，走上支线越行
  4. 快车（A站）：SW_AD反位，走下支线越行
  5. switches设置：SW_AB反位、SW_AD反位
- 示例：A站130km/h快车 + B站60km/h匀速车 + D站40km/h慢车（停靠10s）→ C站
  输出signals: [{"id":"S_A1","aspect":"G"}, {"id":"S_B1","aspect":"G"}, {"id":"S_BRANCH_END","aspect":"G"}]
  输出switches: [{"id":"SW_AB","position":"reverse"}, {"id":"SW_AD","position":"reverse"}]

**场景3：单列车调度**
- 识别条件：只有一列车运行
- 调度策略：设置信号机为绿灯，确保路径畅通
- 无需时序规则

**场景4：多列车顺序通行**
- 识别条件：多列车、速度相近、无越行需求
- 调度策略：设置信号机控制间隔，确保安全距离
- 可能需要规则：根据前车位置控制后车信号

**场景5：列车停车等待**
- 识别条件：需要协调列车通过顺序
- 调度策略：设置信号机为红灯，控制列车停车
- 可能需要规则：前车通过后开放信号

【关键位置参考】
- SW_AB道岔位置：x=781，判断"通过SW_AB"：列车x>800
- SW_AD道岔位置：x=404

【输出要求】
1. 先分析当前属于哪种场景
2. 根据场景生成相应的调度方案
3. **重要**：signals数组必须包含所有需要开放的信号机（始发站信号机必须设为绿灯）
4. **重要**：对于越行场景，必须在rules中添加道岔切换规则
5. 严格按照以下JSON格式输出（不要包含任何其他文字）：

{
  "scenario": "场景类型（overtaking/single/sequential/waiting）",
  "signals": [{"id": "S_A1", "aspect": "G"}],
  "switches": [{"id": "SW_AB", "position": "normal"}],
  "trains": [],
  "rules": [
    {
      "id": "rule_1",
      "condition": {
        "type": "train_position",
        "trainId": "列车ID",
        "operator": ">",
        "position": 800
      },
      "action": {
        "type": "switch",
        "targetId": "SW_AB",
        "value": "reverse"
      },
      "executed": false,
      "description": "规则说明"
    }
  ],
  "description": "方案说明（包含场景分析）"
}`

  const systemPrompt = `你是一名专业的铁路调度员，负责4站线路（A-B-C-D）的列车调度。你必须严格按照JSON格式输出调度方案，不要包含任何解释性文字。`

  const response = await callDeepSeek(prompt, systemPrompt)

  let jsonStr = response.trim()
  if (jsonStr.startsWith('```json')) {
    jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '')
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/```\n?/g, '')
  }

  try {
    return JSON.parse(jsonStr)
  } catch (e) {
    throw new Error('AI返回的JSON格式无效：' + jsonStr)
  }
}
