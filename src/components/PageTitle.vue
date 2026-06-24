<script setup>
import { theme } from "@stores/theme";
import Card from "@components/Card.vue";

defineProps({
  icon: { default: null },
  title: { type: String, default: "" },
});
</script>

<template>
  <Card
    class="flex items-center justify-between gap-4 px-6 h-16 min-h-16 shrink-0"
  >
    <div class="flex items-center gap-3">
      <component
        v-if="icon"
        :is="icon"
        :class="[
          'w-5 h-5 shrink-0',
          theme.grayscale ? 'text-white' : 'text-main',
        ]"
      />
      <h1 class="font-bold text-lg text-white">{{ title }}</h1>
    </div>
    <slot />
  </Card>
</template>
