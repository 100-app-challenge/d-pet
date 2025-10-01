import type { TrayIconEvent, TrayIconOptions } from '@tauri-apps/api/tray'
import { Image } from '@tauri-apps/api/image'
import { Menu } from '@tauri-apps/api/menu'
import { TrayIcon } from '@tauri-apps/api/tray'
import { Window } from '@tauri-apps/api/window'
import ico from '@/assets/icon.png'
import UNLOCK from '@/assets/images/mdi--unlocked-outline.png'
import SETTING from '@/assets/images/weui--setting-outlined.png'
import { useSettingStore } from '@/store/setting'
import { createSettingWindow } from './settingWindow'

export default async function buildTray() {
  const options: TrayIconOptions = {
    tooltip: 'd-pet',
    icon: await Image.fromBytes(await (await fetch(ico)).arrayBuffer()),
    menu: await Menu.new({
      items: [
        {
          id: 'unlock',
          icon: await Image.fromBytes(await (await fetch(UNLOCK)).arrayBuffer()),
          text: '解锁',
          action: async () => {
            const store = useSettingStore()
            store.lockChange(false)
          },
        },
        {
          id: 'setting',
          icon: await Image.fromBytes(await (await fetch(SETTING)).arrayBuffer()),
          text: '设置',
          action: async () => {
            await createSettingWindow()
          },
        },
        {
          id: 'quit',
          text: '退出',
          action: async () => {
            const windows = await Window.getAll()
            windows.forEach((window) => {
              window.close()
            })
          },
        },
      ],
    }),
    action: async (event: TrayIconEvent) => {
      if (event.type === 'DoubleClick') {
        const windows = await Window.getAll()
        const window
          = windows.find(window => window.label === 'main') || windows[0]

        window?.show()
        window?.setFocus()
      }
    },
  }
  const trayId = localStorage.getItem('trayId')

  if (trayId) {
    try {
      await TrayIcon.removeById(trayId)
    }
    catch (error) {
      console.warn('No existing tray to remove.', error)
    }
  }
  const tray = await TrayIcon.new(options)
  localStorage.setItem('trayId', tray.id)

  return tray
}
