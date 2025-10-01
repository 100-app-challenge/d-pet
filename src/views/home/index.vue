<script setup lang="ts">
import type { MMDLoadFiles } from '@/types/mmd'
import { useWindowSize } from '@vueuse/core'
import { NSpin, useMessage } from 'naive-ui'
import { storeToRefs } from 'pinia'
import Typed from 'typed.js'
import { nextTick, onMounted, ref, watch } from 'vue'
import ControlBar from '@/components/ControlBar.vue'
import { useStore } from '@/store'
import { useSettingStore } from '@/store/setting'

const m = useMessage()
globalThis.window.$message = m

const store = useStore()
const settingStore = useSettingStore()
const {
  modelLists,
  animationLists,
  selectedModel,
  selectedAnimation,
  typedText,
} = storeToRefs(store)
const { isHover, isLocked } = storeToRefs(settingStore)

const contentLoading = ref(true)
const canvasElement = ref<HTMLCanvasElement>()

const { width: windowWidth, height: windowHeight } = useWindowSize()

function mouseenter() {
  if (!isLocked.value) {
    isHover.value = true
  }
}
function mouseleave() {
  isHover.value = false
}

async function changeModel(model: MMDLoadFiles) {
  await store.loadModel(model)
}

async function deleteModel(model: MMDLoadFiles) {
  await store.deleteModel(model)
}

async function changeAnimation(animation: MMDLoadFiles) {
  await store.loadAnimation(animation)
}
async function deleteAnimation(animation: MMDLoadFiles) {
  await store.deleteAnimation(animation)
}
async function selectModelZipOrBpmx(file: File) {
  contentLoading.value = true
  await store.loadModel(file)
  contentLoading.value = false
}

async function addAnimation(file: File) {
  contentLoading.value = true
  await store.loadAnimation(file)
  contentLoading.value = false
}

watch([windowWidth, windowHeight], ([windowWidth, windowHeight]) => {
  if (!canvasElement.value)
    return
  canvasElement.value.width = windowWidth - 40
  canvasElement.value.height = windowHeight
})

let typed: Typed
let typedTimer: NodeJS.Timeout
watch(typedText, (text) => {
  if (text) {
    clearTimeout(typedTimer)
    typed?.destroy()
    typed = new Typed('#type-text', {
      strings: [text],
      startDelay: 0,
      fadeOutDelay: 0,
      backDelay: 0,
      typeSpeed: 0,
      backSpeed: 0,
      showCursor: false,
      onComplete: () => {
        typedTimer = setTimeout(() => {
          typed?.destroy()
          typedText.value = ''
        }, 2000)
      },
    })
    typed.start()
  }
})

onMounted(async () => {
  await nextTick()
  await store.initWindow(canvasElement.value!)
  await store.initResources(canvasElement.value!)
  contentLoading.value = false
})
</script>

<template>
  <div
    class="w-full h-full rounded-[12px] transition-all overflow-hidden"
  >
    <NSpin v-model:show="contentLoading">
      <div
        class="main-content flex w-full justify-end h-full overflow-hidden "
        @mouseenter="mouseenter"
        @mouseleave="mouseleave"
      >
        <ControlBar
          v-model:show="isHover"
          v-model:lock="isLocked"
          :models="modelLists"
          :animations="animationLists"
          :selected-model="selectedModel"
          :selected-animation="selectedAnimation"
          class="flex-shrink-0"
          @change-model="changeModel"
          @delete-model="deleteModel"
          @change-animation="changeAnimation"
          @delete-animation="deleteAnimation"
          @select-zip-or-bpmx="selectModelZipOrBpmx"
          @add-animation="addAnimation"
          @lock-change="(isLock) => settingStore.lockChange(isLock)"
        />
        <main
          class="relative flex-grow flex select-none"
        >
          <canvas
            ref="canvasElement"
            width="220"
            height="400"
            style="outline: none; background: transparent; border-radius: 12px; overflow: auto;"
            :style="{ border: isHover ? '1px solid white' : '1px solid transparent' }"
          />
          <div
            v-show="typedText"
            id="type-text"
            class="absolute left-0 right-0 bottom-0 text-white bg-black/50 p-2 m-2 text-xs pointer-events-none transition-all duration-300 backdrop-blur-sm"
          />
          <div
            v-show="isHover"
            class="move-point absolute left-0 bottom-0 w-[6px] h-[6px] rounded-lg transition-all cursor-sw-resize bg-gray-5 hover:bg-red "
            @mousedown="store.startResizeDrag"
          />
        </main>
      </div>
      <template #description>
        d-pet 资源加载中
      </template>
    </NSpin>
  </div>
</template>

<style scoped>

</style>
