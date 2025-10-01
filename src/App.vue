<script setup lang="ts">
import type { NDateLocale, NLocale } from 'naive-ui'
import { darkTheme, NConfigProvider, NMessageProvider, useOsTheme } from 'naive-ui'
import { computed, ref } from 'vue'

const locale = ref<NLocale | null>(null)
const dateLocale = ref<NDateLocale | null>(null)

const osTheme = useOsTheme()
const theme = computed(() => (osTheme.value === 'dark' ? darkTheme : null))
</script>

<template>
  <NConfigProvider
    :theme="theme" :locale="locale" :date-locale="dateLocale"
    class="w-full h-full overflow-hidden"
  >
    <NMessageProvider>
      <router-view />
    </NMessageProvider>
  </NConfigProvider>
</template>

<style scoped>

</style>
