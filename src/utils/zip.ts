import type { Unzipped } from 'fflate'
import path from 'node:path'
import * as fs from '@tauri-apps/plugin-fs'
import { unzip } from '@/utils/fflate/browser'

export async function unzipFile(
  file: File,
  outputPath: string,
  onAnimationFile?: (filename: string, content: Uint8Array) => void,
) {
  if (await fs.exists(outputPath, { baseDir: fs.BaseDirectory.AppData })) {
    return
  }

  await fs.mkdir(outputPath, { baseDir: fs.BaseDirectory.AppData, recursive: true })
  const bytes = new Uint8Array(await file.arrayBuffer())
  const unzipped: Unzipped = await new Promise((resolve, reject) => {
    unzip(bytes, {}, (err, data) => {
      if (err) {
        reject(err)
      }
      else {
        resolve(data)
      }
    })
  })
  await Promise.all(Object.entries(unzipped).map(async ([filename, content]) => {
    if (content.length > 0) {
      if (filename.toLowerCase().endsWith('.vmd') || filename.toLowerCase().endsWith('.vpd')) {
        if (onAnimationFile) {
          onAnimationFile(filename, content)
        }
      }
      const filePath = path.join(outputPath, filename)
      const fileDir = filePath.substring(0, filePath.lastIndexOf('/'))
      if (fileDir !== outputPath && !await fs.exists(fileDir, { baseDir: fs.BaseDirectory.AppData })) {
        await fs.mkdir(fileDir, { baseDir: fs.BaseDirectory.AppData, recursive: true })
      }
      await fs.writeFile(filePath, content, { baseDir: fs.BaseDirectory.AppData })
    }
  }))
}
