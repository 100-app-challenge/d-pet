import type { ChatCompletionMessageFunctionToolCall, ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/index.mjs'
import type { MMDLoadFiles } from '@/types/mmd'
import _ from 'lodash'
import { OpenAI } from 'openai'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import SYSTEM from '@/assets/system.txt?raw'
import { get_active_window } from '@/utils/window'
import { useStore } from '.'
import { useSettingStore } from './setting'

export const useAiStore = defineStore('ai', () => {
  const store = useStore()
  const settingStore = useSettingStore()
  const config = {
    model: 'GLM-4-Flash',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4/',
    apiKey: 'aa7f8843d4a84a69a014485df006f757.T2j49dedgVFHuoaT',
  }
  const openai = new OpenAI({
    baseURL: config.baseUrl,
    apiKey: config.apiKey,
    dangerouslyAllowBrowser: true,
    logLevel: 'debug',
    logger: console,
  })

  const historyMessages = ref<ChatCompletionMessageParam[]>([])
  const actionHistories = ref<string[]>([])

  const getSystem = () => {
    const t = `你醒来的时间是:${new Date().toLocaleString()}`
    const model = ` 你现在的人物模型是:${store.selectedModel?.name}`
    return `${SYSTEM}\n${t}\n${model}`
  }

  async function additionalInfo(origin: string) {
    const windowTitle = await get_active_window()
    let w = ''
    if (
      windowTitle
      && !windowTitle.endsWith('DevTools')
      && windowTitle !== 'd-pet') {
      w = `当前正在工作的程序是: "${windowTitle}"`
    }
    const modelChangeInfo = await changeModel()
    let m = ''
    if (modelChangeInfo) {
      m = `你已将人物模型切换为${modelChangeInfo.name}`
    }
    const i = '你偶尔会进行“无聊的动作”等类似的行为;'
    const t = `现在的时间是${new Date().toLocaleString()}`
    return `${m}\n${t}\n${w}\n${i}\n${origin}`
  }

  function getTools(): Array<ChatCompletionTool> {
    return [{
      type: 'function',
      function: {
        name: 'select_model',
        description: '切换人物模型,小概率执行(只有10%的概率真正切换)',
        parameters: {
          type: 'object',
          properties: {
            model: {
              type: 'string',
              description: '要切换的人物模型',
              enum: store.modelNames(),
            },
          },
          required: ['model'],
        },
      },
    }, {
      type: 'function',
      function: {
        name: 'next_action',
        description: '决定接下来的互动行为，必须执行',
        parameters: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              description: '要执行的互动行为的名称',
              enum: store.animationNames().filter(m => !actionHistories.value.includes(m)),
            },
          },
          required: ['action'],
        },
      },
    }]
  }

  async function select_model(name: string) {
    actionHistories.value.push(name)
    const modelFile = store.modelLists.find(m => m.name === name)
    if (modelFile) {
      await store.loadModel(modelFile)
      return `任务模型已切换为${name}`
    }
    else {
      return '人物模型未找到'
    }
  }
  async function next_action(name: string) {
    actionHistories.value.push(name)
    const animationFile = store.animationLists.find(m => m.name === name) || _.sample(store.animationLists)
    if (animationFile) {
      await store.loadAnimation(animationFile)
      return `动作已切换为${name}`
    }
    else {
      return '动作未找到'
    }
  }
  async function handleToolCalls(toolCalls: ChatCompletionMessageFunctionToolCall[]) {
    const results: OpenAI.ChatCompletionToolMessageParam[] = []

    for (const toolCall of toolCalls) {
      if (toolCall.function.name === 'select_model') {
        const args = JSON.parse(toolCall.function.arguments)
        const result = await select_model(args.model)
        results.push({
          tool_call_id: toolCall.id,
          role: 'tool',
          content: result,
        })
      }
      else if (toolCall.function.name === 'next_action') {
        const args = JSON.parse(toolCall.function.arguments)
        const result = await next_action(args.action)
        results.push({
          tool_call_id: toolCall.id,
          role: 'tool',
          content: result,
        })
      }
    }

    return results
  }
  async function generate(content = '请调用next_action函数来执行接下来的互动行为, 请以"【动作】"的格式进行输出, 并说出你的想法。') {
    if (!settingStore.aiEnabled) {
      return
    }
    while (historyMessages.value.length > 8) {
      historyMessages.value.shift()
    }
    while (actionHistories.value.length > 5) {
      actionHistories.value.shift()
    }
    const userMessage: ChatCompletionMessageParam = { role: 'user', content }
    const messages: ChatCompletionMessageParam[] = [
      { role: 'system', content: getSystem() },
      ...historyMessages.value,
      { role: 'user', content: await additionalInfo(userMessage.content as string) },
    ]
    const completion = await openai.chat.completions.create({
      model: config.model,
      messages,
      tools: getTools(),
      tool_choice: 'required',
    })
    const response = completion.choices[0].message

    // 如果有工具调用，处理它们
    if (response.tool_calls && response.tool_calls.length > 0) {
      const toolResults = await handleToolCalls(response.tool_calls as ChatCompletionMessageFunctionToolCall[])
      if (store.keyboardIdle) {
        return '空闲中'
      }

      // 发送工具执行结果回OpenAI
      const secondCompletion = await openai.chat.completions.create({
        model: config.model,
        messages: [
          ...messages,
          ...toolResults,
        ],
      })

      const content = secondCompletion.choices[0].message.content
      // const ret: ChatCompletionMessageParam = {
      //   role: 'assistant',
      //   content,
      // }
      // historyMessages.value.push(...[
      //   userMessage,
      //   ...toolResults,
      //   ret,
      // ])

      store.typedText = content
      return content
    }
    else {
      const match = response.content?.match(/【(.*?)】/)
      if (match && match[1]) {
        const result = await next_action(match[1])
        if (result !== '动作未找到') {
          const secondCompletion = await openai.chat.completions.create({
            model: config.model,
            messages: [
              ...messages,
              {
                role: 'assistant',
                content: result,
              },
            ],
          })
          const content = secondCompletion.choices[0].message.content
          store.typedText = content
          return content
        }
      }
      return await generate()
    }
  }

  async function changeModel(): Promise<MMDLoadFiles | undefined> {
    if (!settingStore.autoSwitchModel) {
      return
    }
    if (Math.random() <= settingStore.modelSwitchProbability) {
      const model = _.sample(store.modelLists)
      if (model) {
        await store.loadModel(model)
        return model
      }
    }
  }

  async function startGenerate() {
    if (!settingStore.aiEnabled) {
      return
    }
    await generate('你已上线, 请开始调用函数，并输出你想说的话')
  }
  return {
    generate,
    startGenerate,
    historyMessages,
  }
})
