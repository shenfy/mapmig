import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      selectFile: () => Promise<any>
      saveProgress: (state: any) => void
      loadProgress: () => Promise<any>
      openExternal: (url: string) => Promise<void>
      clearSession: () => Promise<boolean>
    }
  }
}
