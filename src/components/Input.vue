<script setup>
import { ref } from "vue";
import { theme } from "@stores/theme";
import Container from "./Container.vue";

defineProps({
  label: {},
  modelValue: {},
  placeholder: {},
  type: { default: "text" },
  disabled: { type: Boolean, default: false },
  // `number` troca o tipo do input; `compact` remove a label e centraliza, para caber numa
  // coluna estreita de tabela (o preço de cada item da loja, por exemplo).
  number: { type: Boolean, default: false },
  step: { default: "any" },
  max: { default: 255 },
  compact: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);

const inputRef = ref(null);

function onInput(e) {
  emit("update:modelValue", e.target.value);
}

defineExpose({
  focus() {
    inputRef.value?.focus();
  },
});
</script>

<template>
  <Container
    :class="[
      'relative transition overflow-hidden',
      theme.grayscale ? 'focus-within:ring-white' : 'focus-within:ring-main',
      disabled ? 'opacity-50' : '',
    ]"
  >
    <label
      v-if="!compact"
      class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none"
      >{{ label }}</label
    >
    <input
      ref="inputRef"
      :type="number ? 'number' : type"
      :step="number ? step : undefined"
      :class="[
        'w-full bg-transparent placeholder:text-white/50',
        compact ? 'py-2.5 px-3 text-center' : 'pt-7 pb-3 px-5',
      ]"
      :placeholder="placeholder"
      :value="modelValue"
      :maxlength="number ? undefined : max"
      @input="onInput"
      :disabled="disabled"
    />
  </Container>
</template>
