<script setup lang="ts">
import type { MMDLoadFiles } from '@/types/mmd'
import { useWindowSize } from '@vueuse/core'
import { NSpin, useMessage } from 'naive-ui'
import { storeToRefs } from 'pinia'
import Typed from 'typed.js'
import { onMounted, ref, watch } from 'vue'
import ControlBar from '@/components/ControlBar.vue'
import { useStore } from '@/store'

const m = useMessage()
globalThis.window.$message = m

const store = useStore()
const {
  isHover,
  lockModel,
  modelLists,
  animationLists,
  selectedModel,
  selectedAnimation,
  typedText,
} = storeToRefs(store)

const contentLoading = ref(true)
const canvasElement = ref<HTMLCanvasElement>()

const { width: windowWidth, height: windowHeight } = useWindowSize()

function mouseenter() {
  if (!lockModel.value) {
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
      typeSpeed: 50,
      showCursor: false,
      onComplete: () => {
        typedTimer = setTimeout(() => {
          typed?.destroy()
          typedText.value = ''
        }, 3000)
      },
    })
    typed.start()
  }
})

onMounted(async () => {
  store.initWindow()
  await store.initResources(canvasElement.value!)
  contentLoading.value = false
})
</script>

<template>
  <div class="w-full h-full">
    <NSpin v-model:show="contentLoading">
      <div
        class="main-content flex w-full justify-end h-full overflow-hidden "
        @mouseenter="mouseenter"
        @mouseleave="mouseleave"
      >
        <ControlBar
          v-model:show="isHover"
          v-model:lock="lockModel"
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
          @lock-change="(isLock) => store.lockChange(isLock)"
        />
        <main
          class="container relative flex-grow flex select-none overflow-hidden"
        >
          <canvas
            ref="canvasElement"
            width="220"
            height="400"
            style="outline: none; background: transparent; border-radius: 12px; overflow: hidden;"
            :style="{ border: isHover ? '1px solid white' : '1px solid transparent' }"
          />
          <div
            v-show="typedText"
            id="type-text"
            class="absolute left-0 right-0 bottom-0 text-white bg-black/50 p-2 text-xs pointer-events-none transition-all duration-300 backdrop-blur-sm"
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
