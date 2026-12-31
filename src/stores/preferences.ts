import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { defaultPreferences, keys, readLocal, writeLocal, type Preferences } from '../persistence.ts'

export const usePreferencesStore = defineStore('preferences', () => {
  const saved = readLocal<Partial<Preferences>>(keys.preferences, {}) ?? {}
  const defaults = defaultPreferences()
  const volume = ref(typeof saved.volume === 'number' && Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : defaults.volume)
  const animations = ref(typeof saved.animations === 'boolean' ? saved.animations : defaults.animations)
  const theme = ref(saved.theme === 'felt' || saved.theme === 'midnight' ? saved.theme : defaults.theme)

  watch([volume, animations, theme], () => {
    writeLocal(keys.preferences, { volume: volume.value, animations: animations.value, theme: theme.value })
  })

  return { volume, animations, theme }
})
