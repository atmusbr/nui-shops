<script setup>
import { theme } from "@stores/theme";
</script>

<template>
  <button
    :class="[
      'w-full rounded-md font-medium transition-colors py-1.5 px-3 text-xs flex items-center justify-center gap-2 whitespace-nowrap not-disabled:cursor-pointer disabled:cursor-not-allowed',
      theme.grayscale
        ? 'bg-white text-from hover:bg-neutral-300 disabled:bg-white/50 disabled:hover:bg-white/50'
        : 'bg-main hover:bg-mainHover text-mainText disabled:bg-main/50 disabled:hover:bg-main/50',
    ]"
  >
    <slot />
  </button>
</template>
