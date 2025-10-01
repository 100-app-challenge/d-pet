import { getAllWindows } from '@tauri-apps/api/window'
import { useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { h, ref } from 'vue'

export const useSettingStore = defineStore('setting', () => {
  const isHover = ref(false)
  const isLocked = ref(false)
  const autoFullscreen = useStorage('autoFullscreen', true)
  const fullscreenDuration = useStorage('fullscreenDuration', 300)
  const aiEnabled = useStorage('aiEnabled', true)
  const autoSwitchModel = useStorage('autoSwitchModel', true)
  const modelSwitchProbability = useStorage('modelSwitchProbability', 0.1)
  const actionLoopMode = useStorage<'single' | 'list'>('actionLoopMode', 'list')

  const lockChange = async (isLock: boolean) => {
    isLocked.value = isLock
    const windows = await getAllWindows()
    const window = windows.find(w => w.label === 'main')
    if (isLock) {
      isHover.value = false
      await window?.setIgnoreCursorEvents(true)
      globalThis.window.$message.info(() =>
        h('div', { style: { lineHeight: '1.6', padding: '4px 0' } }, [
          h('div', { style: { fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' } }, [
            '界面已锁定',
          ]),
          h('div', { style: { fontSize: '13px', color: '#666', marginTop: '6px' } }, [
            '在任务栏右键点击小图标进行解锁',
          ]),
        ]))
    }
    else {
      await window?.setIgnoreCursorEvents(false)
      await window?.setAlwaysOnTop(true)
      await window?.setFocus()
    }
  }

  return {
    isHover,
    isLocked,
    autoFullscreen,
    fullscreenDuration,
    aiEnabled,
    autoSwitchModel,
    modelSwitchProbability,
    actionLoopMode,

    lockChange,
  }
})
