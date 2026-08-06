<script setup>
import NoSignal from "@icons/NoSignal.vue";

defineProps({ text: { default: "Carregando" } });
</script>

<template>
  <div
    class="size-full flex flex-col items-center justify-center gap-4 text-white/50"
  >
    <NoSignal class="size-10" />
    <p>{{ text }}</p>
    <!-- Slot para a ação que resolve o vazio (um "Adicionar", tipicamente) ficar junto da
         mensagem, em vez de o admin ter que procurar o botão em outro canto da tela. -->
    <slot />
  </div>
</template>
