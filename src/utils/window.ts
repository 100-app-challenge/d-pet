import { invoke } from '@tauri-apps/api/core'

export async function get_active_window() {
  const ret = await invoke('get_current_window') as any
  return ret.title as string | undefined
}
