import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Provider } from '../lib/providers'

interface SettingsState {
  provider: Provider
  apiKey: string
  model: string
  voiceOn: boolean
  /** false until the user has been through onboarding (picked demo or saved a key) */
  configured: boolean
  update: (patch: Partial<Omit<SettingsState, 'update'>>) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      provider: 'gateway',
      apiKey: '',
      model: '',
      voiceOn: false,
      configured: false,
      update: (patch) => set(patch),
    }),
    { name: 'interactive-ai-settings' },
  ),
)
