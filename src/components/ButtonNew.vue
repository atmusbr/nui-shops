<script setup>
import { theme } from "@stores/theme";
import Plus from "@icons/Plus.vue";

defineProps({ text: {}, to: {}, icon: { default: Plus } });
</script>

<template>
  <component
    :is="to ? 'router-link' : 'button'"
    :to="to ? { name: to } : undefined"
    :class="[
      'flex items-center gap-2 py-1.5 px-3 tracking-widest rounded-md transition-colors text-sm whitespace-nowrap',
      theme.grayscale
        ? 'bg-white text-from hover:bg-neutral-300'
        : 'bg-main hover:bg-mainHover text-mainText',
    ]"
  >
    <component :is="icon" class="size-4 min-w-4" />
    {{ text }}
  </component>
</template>
