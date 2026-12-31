<script setup lang="ts">
import { onMounted, ref } from 'vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" class="game-dialog" aria-labelledby="dialog-title" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div class="dialog-content">
      <header class="dialog-header">
        <h2 id="dialog-title">{{ title }}</h2>
        <button class="dialog-close" aria-label="Close" @click="emit('close')">×</button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
