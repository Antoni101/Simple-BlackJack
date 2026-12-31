import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { defaultPreferences, keys, readLocal, writeLocal, type Preferences, type Theme } from '../persistence.ts'
import type { CardBack } from '../progression.ts'

export const usePreferencesStore = defineStore('preferences', () => {
  const saved = readLocal<Partial<Preferences>>(keys.preferences, {}) ?? {}
  const defaults = defaultPreferences()
  const volume = ref(typeof saved.volume === 'number' && Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : defaults.volume)
  const animations = ref(typeof saved.animations === 'boolean' ? saved.animations : defaults.animations)
  const theme = ref<Theme>(saved.theme && ['purple','felt','midnight','ruby','gold'].includes(saved.theme) ? saved.theme : defaults.theme)
  const cardBack = ref<CardBack>(saved.cardBack && ['classic','royal','neon','gold'].includes(saved.cardBack) ? saved.cardBack : defaults.cardBack)

  watch([volume, animations, theme, cardBack], () => {
    writeLocal(keys.preferences, { volume: volume.value, animations: animations.value, theme: theme.value, cardBack: cardBack.value })
  })
  return { volume, animations, theme, cardBack }
})
