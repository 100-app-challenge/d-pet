import path from 'node:path'
import * as fs from '@tauri-apps/plugin-fs'
import JSZip from 'jszip'

export async function unzipFile(file: File, outputPath: string) {
  if (await fs.exists(outputPath, { baseDir: fs.BaseDirectory.AppData })) {
    return
  }
  await fs.mkdir(outputPath, { baseDir: fs.BaseDirectory.AppData, recursive: true })
  const zip = new JSZip()
  const loadedZip = await zip.loadAsync(await file.arrayBuffer())
  const fileEntries = Object.entries(loadedZip.files)
  for (const [filename, fileEntry] of fileEntries) {
    if (fileEntry.dir) {
      continue
    }
    const fileData = await fileEntry.async('uint8array')
    const filePath = path.join(outputPath, filename)
    const fileDir = filePath.substring(0, filePath.lastIndexOf('/'))
    if (fileDir !== outputPath && !await fs.exists(fileDir, { baseDir: fs.BaseDirectory.AppData })) {
      await fs.mkdir(fileDir, { baseDir: fs.BaseDirectory.AppData, recursive: true })
    }
    await fs.writeFile(filePath, fileData, { baseDir: fs.BaseDirectory.AppData })
  }
}
