import {
  getAllWebviewWindows,
  WebviewWindow,
} from '@tauri-apps/api/webviewWindow'

export const SUB_WINDOW_WIDTH = 400
export const SUB_WINDOW_HEIGHT = 500
export const SETTING_WINDOW_LABEL = 'setting'

export async function createSubWindow(url: string, title: string, label: string) {
  let message = ''
  let success = true
  try {
    const allWindows = await getAllWebviewWindows()
    const settingWindow = allWindows.find(
      window => window.label === label,
    )
    if (settingWindow) {
      await settingWindow.show()
      await settingWindow.setFocus()
      return
    }

    const openUrl = url || 'index.html'
    const newTitle = title || '新窗口'
    const webview_window = new WebviewWindow(label, {
      url: openUrl,
      title: newTitle,
      zoomHotkeysEnabled: false,
      width: SUB_WINDOW_WIDTH,
      height: SUB_WINDOW_HEIGHT,
      minWidth: SUB_WINDOW_WIDTH,
      minHeight: SUB_WINDOW_HEIGHT,
      alwaysOnTop: false,
      skipTaskbar: false,
      center: true,
      decorations: false,
      visible: true,
      resizable: false,
    })
    webview_window.once('tauri://created', async () => {
      message = '打开成功'
    })

    webview_window.once('tauri://error', (e) => {
      message = `打开${newTitle}报错: ${e}`
      success = false
    })
    return { success, message, webview: webview_window }
  }
  catch (error) {
    console.error(error)
    return { success: false, message: error }
  }
}

export async function createSettingWindow() {
  await createSubWindow('/setting', 'd-pet设置', SETTING_WINDOW_LABEL)
}

export async function closeSettingWindow() {
  const allWindows = await getAllWebviewWindows()
  const settingWindow = allWindows.find(
    window => window.label === SETTING_WINDOW_LABEL,
  )
  if (settingWindow) {
    await settingWindow.hide()
  }
}
