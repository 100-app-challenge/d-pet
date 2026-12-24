<script setup lang='ts'>
import type { MMDLoadFiles } from '@/types/mmd'
import { Icon } from '@iconify/vue'
import { NButton, NList, NListItem, NPopconfirm, NPopover, NTooltip } from 'naive-ui'
import { ref } from 'vue'
import { createSettingWindow } from '@/utils/settingWindow'

const props = defineProps<{
  models: MMDLoadFiles[]
  animations: MMDLoadFiles[]
  selectedModel?: MMDLoadFiles
  selectedAnimation?: MMDLoadFiles
  onChangeModel: (model: MMDLoadFiles) => Promise<void>
  onDeleteModel: (model: MMDLoadFiles) => Promise<void>
  onChangeAnimation: (animation: MMDLoadFiles) => Promise<void>
  onDeleteAnimation: (animation: MMDLoadFiles) => Promise<void>
  onSelectZipOrBpmx: (file: File) => Promise<void>
  onAddAnimation: (file: File) => Promise<void>
  onLockChange: (isLock: boolean) => void
}>()

const show = defineModel<boolean>('show', { default: true })

const isLock = defineModel<boolean>('isLock', { default: false })

const zipFileInput = ref<HTMLInputElement>()
const vmdFileInput = ref<HTMLInputElement>()

function triggerModelZipSelect() {
  zipFileInput.value?.click()
}
function triggerVmdSelect() {
  vmdFileInput.value?.click()
}

async function handleZipOrBpmxFileSelect(event: Event) {
  const target = event.target as HTMLInputElement

  const file = target.files?.[0]

  if (!file)
    return

  if (!file.name.toLowerCase().endsWith('.zip') && !file.name.toLowerCase().endsWith('.bpmx')) {
    window.$message.error('请选择zip或bpmx格式的文件')
    return
  }
  await props.onSelectZipOrBpmx(file)
}

async function handleVmdFileSelect(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (!file)
    return

  if (!file.name.toLowerCase().endsWith('.vmd') && !file.name.toLowerCase().endsWith('.zip')) {
    window.$message.error('请选择vmd或zip格式的文件')
    return
  }

  await props.onAddAnimation(file)
}
</script>

<template>
  <div class="flex flex-col flex-shrink-0 items-center gap-2 w-[40px] h-full overflow-hidden">
    <div
      v-if="show && !isLock"
      class="flex flex-col max-h-screen w-full overflow-y-auto scrollbar-none overflow-x-hidden items-center gap-2 bg-[#00000040] backdrop-blur-sm  p-1 rounded-lg"
    >
      <input
        ref="zipFileInput"
        type="file"
        accept=".zip,.bpmx"
        :style="{ display: 'none' }"
        @change="handleZipOrBpmxFileSelect"
      >
      <input
        ref="vmdFileInput"
        type="file"
        accept=".zip,.vmd"
        :style="{ display: 'none' }"
        @change="handleVmdFileSelect"
      >

      <NPopover
        placement="right-start"
        trigger="hover"
        to=".main-content"
        class="!p-1"
      >
        <template #trigger>
          <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
            <template #trigger>
              <NButton
                circle
                strong
                secondary
                type="info"
              >
                M
              </NButton>
            </template>
            切换模型
          </NTooltip>
        </template>
        <NList class="model-list max-w-full max-h-[200px] p-0 overflow-auto" hoverable clickable size="small">
          <NListItem v-for=" model in models" :key="model.name">
            <div class="flex items-center gap-2">
              <div
                class="text-xs p-0 m-0 flex-grow"
                :class="selectedModel?.name === model.name ? 'text-blue' : ''"
                @click="() => onChangeModel(model)"
              >
                {{ model.name }}
              </div>
              <NPopconfirm
                negative-text="取消"
                :negative-button-props="{ size: 'tiny' }"
                positive-text="确定"
                :positive-button-props="{ size: 'tiny' }"
                :show-icon="false"
                @positive-click="() => onDeleteModel(model)"
              >
                <template #trigger>
                  <div
                    class="flex-shrink-0 text-gray-4 hover:text-red"
                    @click.stop
                  >
                    <Icon icon="fluent:delete-20-regular" width="18" height="18" />
                  </div>
                </template>

                <div class="text-xs">
                  确认删除该模型吗？
                </div>
              </NPopconfirm>
            </div>
          </NListItem>
        </NList>
      </NPopover>

      <NPopover
        placement="right-start"
        trigger="hover"
        to=".main-content"
        class="!p-1"
      >
        <template #trigger>
          <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
            <template #trigger>
              <NButton
                circle
                strong
                secondary
                type="info"
              >
                A
              </NButton>
            </template>
            选择动作
          </NTooltip>
        </template>
        <NList class="model-list w-[160px] max-h-[200px] p-0 overflow-auto" hoverable clickable size="small">
          <NListItem v-for=" animation in animations" :key="animation.name">
            <div class="flex items-center gap-2">
              <div
                class="text-xs p-0 m-0 flex-grow"
                :class="selectedAnimation?.name === animation.name ? 'text-blue' : ''"
                @click="() => onChangeAnimation(animation)"
              >
                {{ animation.name }}
              </div>
              <NPopconfirm
                negative-text="取消"
                :negative-button-props="{ size: 'tiny' }"
                positive-text="确定"
                :positive-button-props="{ size: 'tiny' }"
                :show-icon="false"
                @positive-click="() => onDeleteAnimation(animation)"
              >
                <template #trigger>
                  <div
                    class="flex-shrink-0 text-gray-4 hover:text-red"
                    @click.stop
                  >
                    <Icon icon="fluent:delete-20-regular" width="18" height="18" />
                  </div>
                </template>

                <div class="text-xs">
                  确认删除该动作吗？
                </div>
              </NPopconfirm>
            </div>
          </NListItem>
        </NList>
      </NPopover>

      <NPopover
        placement="right-start"
        trigger="hover"
        to=".main-content"
        class="!p-1"
      >
        <template #trigger>
          <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
            <template #trigger>
              <NButton circle strong secondary type="info">
                <template #icon>
                  <Icon icon="material-symbols:upload-rounded" width="18" height="18" />
                </template>
              </NButton>
            </template>
            载入模型/动作
          </NTooltip>
        </template>
        <NList class="model-list w-[160px] max-h-[200px] p-0 overflow-auto" hoverable clickable size="small">
          <NListItem>
            <div class="flex items-center gap-2">
              <div
                class="text-xs p-0 m-0 flex-grow hover:text-blue"
                @click="triggerModelZipSelect"
              >
                载入模型
              </div>
            </div>
          </NListItem>
          <NListItem>
            <div class="flex items-center gap-2">
              <div
                class="text-xs p-0 m-0 flex-grow hover:text-blue"
                @click="triggerVmdSelect"
              >
                载入动作
              </div>
            </div>
          </NListItem>
        </NList>
      </NPopover>

      <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
        <template #trigger>
          <NButton circle strong secondary type="info" @click="() => createSettingWindow()">
            <template #icon>
              <Icon icon="lets-icons:setting-fill" width="18" height="18" />
            </template>
          </NButton>
        </template>
        更多设置
      </NTooltip>

      <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
        <template #trigger>
          <div
            data-tauri-drag-region
            class="border-1 border-transparent rounded-full p-[6px] hover:bg-[#2080f038] cursor-move transition-all"
          >
            <Icon
              icon="lets-icons:move-alt" width="18" height="18" color="#207EED" class="pointer-events-none"
            />
          </div>
        </template>
        移动位置
      </NTooltip>

      <NTooltip to=".main-content" :keep-alive-on-hover="false" :duration="0" :animated="false">
        <template #trigger>
          <NButton circle strong secondary type="info" @click="() => onLockChange(true)">
            <template #icon>
              <Icon icon="ic:round-lock-open" width="18" height="18" />
            </template>
          </NButton>
        </template>
        锁定(任务栏右键图标解锁)
      </NTooltip>
    </div>
    <div v-else class="w-[40px]" />
  </div>
</template>

<style scoped>
.n-list-item {
  padding: 6px !important;
}
.n-popconfirm__body {
  color: var(--n-text-color) !important;
}
</style>
