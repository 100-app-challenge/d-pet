import type { TrayIconEvent, TrayIconOptions } from '@tauri-apps/api/tray'
import { Image } from '@tauri-apps/api/image'
import { Menu } from '@tauri-apps/api/menu'
import { TrayIcon } from '@tauri-apps/api/tray'
import { Window } from '@tauri-apps/api/window'
import ico from '@/assets/icon.png'
import { useStore } from '@/store'

export default async function buildTray() {
  const options: TrayIconOptions = {
    tooltip: 'd-pet',
    icon: await Image.fromBytes(await (await fetch(ico)).arrayBuffer()),
    menu: await Menu.new({
      items: [
        {
          id: 'unlock',
          text: '🔒 解锁',
          action: async () => {
            const store = useStore()
            store.lockChange(false)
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
