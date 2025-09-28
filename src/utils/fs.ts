import path from 'node:path'
import * as fs from '@tauri-apps/plugin-fs'

export interface ListFile {
  name: string
  path: string
  isDirectory: boolean
}
export async function listAllFilesRecursively(dirPath = 'models', baseDir = fs.BaseDirectory.AppData) {
  const files: ListFile[] = []

  const readDirRecursive = async (currentPath: string) => {
    const entries = await fs.readDir(currentPath, { baseDir })

    for (const entry of entries) {
      const fullPath = `${currentPath}/${entry.name}`

      files.push({
        name: entry.name,
        path: fullPath,
        isDirectory: entry.isDirectory,
      })

      if (entry.isDirectory) {
        await readDirRecursive(fullPath)
      }
    }
  }

  await readDirRecursive(dirPath)
  return files
}

export async function copyTo(dir: string, file: File, existOk = true) {
  if (await fs.exists(dir, { baseDir: fs.BaseDirectory.AppData })) {
    if (existOk) {
      return
    }
  }
  else {
    await fs.mkdir(dir, { baseDir: fs.BaseDirectory.AppData, recursive: true })
  }

  await fs.writeFile(
    path.join(dir, file.name),
    new Uint8Array(await file.arrayBuffer()),
    { baseDir: fs.BaseDirectory.AppData },
  )
}
