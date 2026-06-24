<script setup>
import { computed } from "vue";
import Corner from "@icons/Corner.vue";
import { getItemDef, theme } from "@stores/theme";

const rarityNames = {
  common: "Comum",
  rare: "Raro",
  epic: "Épico",
  legendary: "Lendário",
};

const props = defineProps({
  itemId: { type: String, required: true },
  price: { type: Number, default: 0 },
  show: { type: Boolean, default: false },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
});

const def = computed(() => getItemDef(props.itemId));

const style = computed(() => {
  let left = props.x + 12;
  let top = props.y + 12;
  if (left + 320 > window.innerWidth) left = props.x - 320 - 12;
  if (left < 0) left = 10;
  if (top + 200 > window.innerHeight) top = window.innerHeight - 210;
  if (top < 0) top = 10;
  return { left: `${left}px`, top: `${top}px` };
});
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="show && def"
        class="fixed z-[9999] bg-from/95 ring-1 ring-white/10 py-4 px-5 rounded-xl pointer-events-none w-72 text-sm"
        :style="style"
      >
        <h3 class="text-base font-semibold">{{ def.Name }}</h3>
        <p
          v-if="def.Description"
          class="text-white/50 text-xs mt-1"
          v-html="def.Description"
        />
        <div class="border-t border-white/10 my-3" />
        <div class="text-xs space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Preço:</span>
            <span
              :class="theme.grayscale ? 'text-white' : 'text-main'"
              class="font-semibold"
            >
              {{ theme.currency ?? "R$" }}{{ price.toLocaleString("pt-BR") }}
            </span>
          </div>
          <div
            v-if="def.Weight != null"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Peso:</span>
            <span
              >{{
                new Intl.NumberFormat("pt-BR", {
                  maximumFractionDigits: 3,
                }).format(def.Weight)
              }}
              Kg</span
            >
          </div>
          <div
            v-if="def.Rarity && rarityNames[def.Rarity]"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Raridade:</span>
            <span
              :class="{
                'text-common': def.Rarity === 'common',
                'text-rare': def.Rarity === 'rare',
                'text-epic': def.Rarity === 'epic',
                'text-legendary': def.Rarity === 'legendary',
              }"
              >{{ rarityNames[def.Rarity] }}</span
            >
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
