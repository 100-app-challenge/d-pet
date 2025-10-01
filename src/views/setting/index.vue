<script setup lang="ts">
import {
  NButton,
  NCard,
  NInputNumber,
  NList,
  NListItem,
  NRadioButton,
  NRadioGroup,
  NSpace,
  NSwitch,
  NThing,
} from 'naive-ui'
import { useSettingStore } from '@/store/setting'
import { closeSettingWindow } from '@/utils/settingWindow'

const settingsStore = useSettingStore()

function handleClose() {
  closeSettingWindow()
}
</script>

<template>
  <NCard
    title="d-pet 设置"
    :header-style="{ fontWeight: 'bold' }"
    class="w-full h-full overflow-y-auto overflow-x-hidden"
  >
    <NList hoverable clickable>
      <NListItem show-divider>
        <NThing title="闲时自动全屏">
          <template #header-extra>
            <NSwitch v-model:value="settingsStore.autoFullscreen" />
          </template>
          <template v-if="settingsStore.autoFullscreen" #default>
            <div class="flex items-center justify-between">
              <div>时长(秒)</div>
              <NInputNumber
                v-model:value="settingsStore.fullscreenDuration"
                :min="1"
                :max="6000000"
                class="w-[100px]"
                size="small"
                placeholder="时长"
              />
            </div>
          </template>
        </NThing>
      </NListItem>
      <NListItem show-divider>
        <NThing title="启用AI">
          <template #header-extra>
            <NSwitch v-model:value="settingsStore.aiEnabled" />
          </template>
          <template #default>
            <div
              v-if="settingsStore.aiEnabled"
              class="flex items-center justify-between"
            >
              <div>切换模型概率</div>
              <NInputNumber
                v-model:value="settingsStore.modelSwitchProbability"
                :min="0"
                :step="0.1"
                :max="1"
                class="w-[100px]"
                size="small"
                placeholder="概率"
              />
            </div>
            <div v-else class="flex items-center justify-between">
              <div>
                播放模式
              </div>
              <NRadioGroup v-model:value="settingsStore.actionLoopMode">
                <NRadioButton
                  :checked="settingsStore.actionLoopMode === 'single'"
                  value="single"
                  label="单个循环"
                />
                <NRadioButton
                  :checked="settingsStore.actionLoopMode === 'list'"
                  value="list"
                  label="列表循环"
                />
              </NRadioGroup>
            </div>
          </template>
        </NThing>
      </NListItem>
      <NSpace />
      <div class="p-2 text-xs text-gray-6/50">
        软件中示例模型及动作来自网络,如有不妥,联系删除
      </div>
    </NList>

    <!-- 底部关闭按钮 -->
    <template #footer>
      <div class="flex justify-center items-center">
        <NButton type="primary" @click="handleClose">
          关闭
        </NButton>
      </div>
    </template>
  </NCard>
</template>

<style scoped>

</style>
