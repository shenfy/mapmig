import fs from 'fs'
import path from 'path'
import { app } from 'electron'

const STORE_PATH = path.join(app.getPath('userData'), 'progress.json')

export interface AppState {
  places: any[]
  currentIndex: number
}

export function saveState(state: AppState): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2))
  } catch (error) {
    console.error('Failed to save state:', error)
  }
}

export function loadState(): AppState | null {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = fs.readFileSync(STORE_PATH, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    console.error('Failed to load state:', error)
  }
  return null
}

export function clearState(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      fs.unlinkSync(STORE_PATH)
    }
  } catch (error) {
    console.error('Failed to clear state:', error)
  }
}
