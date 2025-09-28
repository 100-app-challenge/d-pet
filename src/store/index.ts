import type { TrayIcon } from '@tauri-apps/api/tray'
import type { Window } from '@tauri-apps/api/window'
import type { MMDLoadFiles } from '@/types/mmd'
import nodePath from 'node:path'
import { getCurrentWindow } from '@tauri-apps/api/window'
import * as fs from '@tauri-apps/plugin-fs'
import { useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { h, onMounted, onUnmounted, ref } from 'vue'
import { copyTo, listAllFilesRecursively } from '@/utils/fs'
import buildTray from '@/utils/tray'
import { unzipFile } from '@/utils/zip'
import { useAiStore } from './ai'
import { useMMDStore } from './mmd'

export const useStore = defineStore('store', () => {
  const mmdStore = useMMDStore()
  const window = ref<Window>()

  const isHover = ref(false)
  const lockModel = useStorage('isLock', false)

  const modelLists = ref<MMDLoadFiles[]>([])
  const selectedModel = useStorage<MMDLoadFiles | undefined>('selectedModel', undefined, undefined, {
    serializer: {
      read: v => v ? JSON.parse(v) : undefined,
      write: v => JSON.stringify(v),
    },
  })
  const animationLists = ref<MMDLoadFiles[]>([])
  const selectedAnimation = useStorage<MMDLoadFiles | undefined>('selectedVMD', undefined, undefined, {
    serializer: {
      read: v => v ? JSON.parse(v) : undefined,
      write: v => JSON.stringify(v),
    },
  })
  const initDataLoaded = ref(false)

  const modelNames = () => {
    return modelLists.value.map(item => item.name)
  }
  const animationNames = () => {
    return animationLists.value.map(item => item.name)
  }

  /**
   * 切换锁定模式
   */
  const lockChange = (isLock: boolean) => {
    lockModel.value = isLock
    if (isLock) {
      isHover.value = false
      window.value?.setIgnoreCursorEvents(true)
      globalThis.window.$message.info(() =>
        h('div', { style: { lineHeight: '1.6', padding: '4px 0' } }, [
          h('div', { style: { fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' } }, [
            h('span', { innerHTML: '🔒' }),
            '界面已锁定',
          ]),
          h('div', { style: { fontSize: '13px', color: '#666', marginTop: '6px' } }, [
            '在任务栏右键点击小图标进行解锁',
          ]),
        ]))
    }
    else {
      window.value?.setIgnoreCursorEvents(false)
    }
  }

  /**
   * 初始化窗口
   */
  const initWindow = () => {
    window.value = getCurrentWindow()
    window.value.setBackgroundColor('#ffffff00')
    window.value.setSkipTaskbar(true)
    window.value.setAlwaysOnTop(true)
    window.value?.setIgnoreCursorEvents(false)
  }

  async function loadModel(modelInfo: MMDLoadFiles): Promise<boolean>
  async function loadModel(file: File): Promise<boolean>
  async function loadModel(modelInfo: MMDLoadFiles | File) {
    if (modelInfo instanceof File) {
      // 先保存到appData中
      const file = modelInfo
      const suffix = file.name.split('.').pop()
      if (suffix === 'zip') {
        const fileDir = `models/${file.name.split('.')[0]}`
        try {
          await unzipFile(file, fileDir)
          const listFiles = await listAllFilesRecursively(fileDir)
          modelInfo = {
            name: file.name.split('.')[0],
            listFiles,
          }
        }
        catch (error) {
          console.error('加载模型失败:', error)
          await fs.remove(fileDir, { baseDir: fs.BaseDirectory.AppData })
          throw new Error('加载模型失败')
        }
      }
      else if (suffix === 'bpmx' || suffix === 'pmd') {
        const modelPath = nodePath.join('models/', file.name.split('.')[0])
        await copyTo(modelPath, file)
        const listFiles = await listAllFilesRecursively(modelPath)
        modelInfo = {
          name: file.name.split('.')[0],
          listFiles,
        }
      }
      else {
        throw new Error('Unsupported file type')
      }
    }
    if (modelInfo instanceof File) {
      throw new TypeError('载入model文件失败')
    }
    const mesh = await mmdStore.loadModelFile(modelInfo)
    if (mesh) {
      if (!modelLists.value.find(item => item.name === modelInfo.name)) {
        modelLists.value.push(modelInfo)
      }
      selectedModel.value = modelInfo
      return true
    }
    return false
  }

  async function loadAnimation(animationInfo: MMDLoadFiles): Promise<boolean>
  async function loadAnimation(file: File): Promise<boolean>
  async function loadAnimation(animationInfo: MMDLoadFiles | File) {
    if (animationInfo instanceof File) {
      // 先保存到appData中
      const file = animationInfo
      const animationPath = nodePath.join('animations/', file.name.split('.')[0])
      await copyTo(animationPath, file)
      const listFiles = await listAllFilesRecursively(animationPath)
      animationInfo = {
        name: file.name.split('.')[0],
        listFiles,
      }
    }
    if (animationInfo instanceof File) {
      throw new TypeError('载入model文件失败')
    }

    const animation = await mmdStore.loadAnimationFile(animationInfo)
    if (animation) {
      if (!animationLists.value.find(item => item.name === animationInfo.name)) {
        animationLists.value.push(animationInfo)
      }
      selectedAnimation.value = animationInfo

      return true
    }
    return false
  }

  const deleteModel = async (model: MMDLoadFiles) => {
    if (modelLists.value.length === 1) {
      globalThis.window.$message.warning('至少保留一个模型')
    }
    else {
      if (selectedModel.value?.name === model.name) {
        const newModel = modelLists.value.filter(m => m.name !== model.name)[0]
        await loadModel(newModel)
      }

      modelLists.value = modelLists.value.filter(m => m.name !== model.name)
      await fs.remove(`models/${model.name}`, { baseDir: fs.BaseDirectory.AppData, recursive: true })
      globalThis.window.$message.success('模型已删除')
    }
  }

  const deleteAnimation = async (animation: MMDLoadFiles) => {
    if (animationLists.value.length === 1) {
      globalThis.window.$message.warning('至少保留一个动作')
    }
    else {
      if (selectedAnimation.value?.name === animation.name) {
        const newAnimation = animationLists.value.filter(m => m.name !== animation.name)[0]
        await loadAnimation(newAnimation)
      }

      animationLists.value = animationLists.value.filter(m => m.name !== animation.name)
      await fs.remove(`animations/${animation.name}`, { baseDir: fs.BaseDirectory.AppData, recursive: true })
      globalThis.window.$message.success('动作已删除')
    }
  }

  async function unzipInitModelAndAnimations() {
    const modelFiles = ['萤.zip', '梵天.bpmx', '瓦吉特.zip', 'Kanami.zip', '弱音.zip', 'TDAMiku.zip']
    for (const file of modelFiles) {
      const path = `/models/${file}`
      const response = await fetch(path)
      const arrayBuffer = await response.arrayBuffer()
      const f = new File([arrayBuffer], file)
      Object.defineProperty(f, 'webkitRelativePath', {
        value: `models/${file}`,
        writable: false,
        enumerable: true,
      })
      const fileDir = `models/${f.name.split('.')[0]}`
      if (file.endsWith('.zip')) {
        try {
          await unzipFile(f, fileDir)
        }
        catch (error) {
          console.error('unzip model failed', fileDir, error)
        }
      }
      else {
        if (!await fs.exists(fileDir, { baseDir: fs.BaseDirectory.AppData })) {
          await fs.mkdir(fileDir, { baseDir: fs.BaseDirectory.AppData, recursive: true })
          await fs.writeFile(
            nodePath.join(fileDir, file),
            new Uint8Array(await f.arrayBuffer()),
            {
              baseDir: fs.BaseDirectory.AppData,
            },
          )
        }
      }
    }
    initDataLoaded.value = true
    const animationFiles: string[] = [
      '摆胸.vmd',
      '大幅招手.vmd',
      '双手欢迎.vmd',
      '跳起来打招呼.vmd',
      '跳起来打招呼2.vmd',
      '弯腰.vmd',
      '扭腰.vmd',
      '无聊的动作.vmd',
      '舞蹈-风催雨.vmd',
      '舞蹈-鸽子摇.vmd',
      '舞蹈-经典动作.vmd',
      '舞蹈-rockyourbody.vmd',
      '摇头.vmd',
      '跳圈转转.vmd',
      '左右踩脚.vmd',
      '左右向上摇手.vmd',
      '左右摇摆.vmd',
    ]
    for (const file of animationFiles) {
      const path = `/animations/${file}`
      const response = await fetch(path)
      const arrayBuffer = await response.arrayBuffer()
      const f = new File([arrayBuffer], file)
      Object.defineProperty(f, 'webkitRelativePath', {
        value: `animations/${file}`,
        writable: false,
        enumerable: true,
      })
      const animationPath = nodePath.join('animations/', f.name.split('.')[0])
      await copyTo(animationPath, f)
    }
  }

  /**
   * 加载所有模型文件
   */
  const loadDirModels = async () => {
    try {
      const dirs = await fs.readDir('models', { baseDir: fs.BaseDirectory.AppData })
      for (const modelDir of dirs) {
        const modelFiles = await listAllFilesRecursively(`models/${modelDir.name}`, fs.BaseDirectory.AppData)
        const info = {
          name: modelDir.name,
          listFiles: modelFiles,
        }
        if (!modelLists.value.some(model => model.name === modelDir.name)) {
          modelLists.value.push(info)
        }
      }
    }
    catch (error) {
      console.error('读取模型目录失败:', error)
    }
  }

  const loadDirAnimations = async () => {
    try {
      const dirs = await fs.readDir('animations', { baseDir: fs.BaseDirectory.AppData })
      for (const animationDir of dirs) {
        const animationFiles = await listAllFilesRecursively(`animations/${animationDir.name}`, fs.BaseDirectory.AppData)
        const info = {
          name: animationDir.name,
          listFiles: animationFiles,
        }
        if (!animationFiles.some(file => file.name === animationDir.name)) {
          animationLists.value.push(info)
        }
      }
    }
    catch (error) {
      console.error('读取animations目录失败:', error)
    }
  }

  const initResources = async (canvas: HTMLCanvasElement) => {
    await mmdStore.createEngine(canvas)
    await unzipInitModelAndAnimations()
    await loadDirModels()
    await loadDirAnimations()

    if (selectedModel.value && modelLists.value.some(m => m.name === selectedModel.value?.name)) {
      await loadModel(selectedModel.value)
    }
    else if (modelLists.value.length) {
      await loadModel(modelLists.value[0])
    }
    const aiStore = useAiStore()
    await aiStore.startGenerate()
    // if (selectedAnimation.value && animationLists.value.some(m => m.name === selectedAnimation.value?.name)) {
    //   await loadAnimation(selectedAnimation.value)
    // }
    // else if (animationLists.value.length) {
    //   await loadAnimation(animationLists.value[0])
    // }
    initDataLoaded.value = true
  }

  const typedText = ref<string | null>()

  let tray: TrayIcon
  onMounted(async () => {
    tray = await buildTray()
  })
  onUnmounted(async () => {
    await tray.close()
  })

  return {
    isHover,
    lockModel,
    initDataLoaded,
    modelLists,
    animationLists,
    selectedModel,
    selectedAnimation,
    modelNames,
    animationNames,
    typedText,

    initWindow,
    initResources,
    lockChange,

    loadModel,
    deleteModel,
    loadAnimation,
    deleteAnimation,
  }
})
