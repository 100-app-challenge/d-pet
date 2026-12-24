import { presetAttributify, presetIcons, presetWind3, transformerDirectives } from 'unocss'

import { defineConfig } from 'unocss/vite'

export default defineConfig({
  presets: [
    presetWind3(),
    presetAttributify(),
    presetIcons(),
  ],
  transformers: [
    transformerDirectives(),
  ],
  rules: [
    ['scrollbar-none', {
      /* IE and Edge */
      '-ms-overflow-style': 'none',
      /* Firefox */
      'scrollbar-width': 'none',
      /* Chrome, Safari and Opera */
      '&::-webkit-scrollbar': 'display: none',
    }],
  ],
})
