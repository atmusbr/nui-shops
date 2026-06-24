<script setup>
import { ref, computed } from "vue";
import { useShopStore } from "@stores/shop";
import { theme, getItemName, getItemImage, getItemDef } from "@stores/theme";
import ActionButton from "@components/ActionButton.vue";
import Corner from "@icons/Corner.vue";

const props = defineProps({ entry: Object });
const shop = useShopStore();

const item = computed(() => shop.items.find((i) => i.id === props.entry.id));
const label = computed(() => getItemName(props.entry.id));
const image = computed(() => getItemImage(props.entry.id));
const total = computed(() => (item.value?.price ?? 0) * props.entry.qty);
const weight = computed(() => getItemDef(props.entry.id)?.Weight ?? null);
const totalWeight = computed(() =>
  weight.value != null ? weight.value * props.entry.qty : null,
);
const rarity = computed(() => getItemDef(props.entry.id)?.Rarity ?? null);
const imageRingClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "ring-common/25";
    case "rare":
      return "ring-rare/25";
    case "epic":
      return "ring-epic/25";
    case "legendary":
      return "ring-legendary/25";
    default:
      return "ring-white/10";
  }
});
const cornerClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "text-common";
    case "rare":
      return "text-rare";
    case "epic":
      return "text-epic";
    case "legendary":
      return "text-legendary";
    default:
      return "text-transparent";
  }
});

const textRef = ref(null);
const infoRef = ref(null);
const isHovering = ref(false);
let resetTimeout = null;

function animateMarquee(el) {
  if (!el) return;
  el.style.transition = "none";
  el.style.transform = "translateX(0)";
  const overflow = el.scrollWidth - el.clientWidth;
  if (overflow <= 0) return;
  setTimeout(() => {
    if (!el) return;
    el.style.transition = `transform ${overflow / 60}s linear`;
    el.style.transform = `translateX(-${overflow}px)`;
  }, 150);
}

function resetMarquee(el) {
  if (!el) return;
  el.style.transition = "transform 0.3s ease";
  el.style.transform = "translateX(0)";
}

const onMouseEnter = () => {
  if (resetTimeout !== null) {
    clearTimeout(resetTimeout);
    resetTimeout = null;
  }
  isHovering.value = true;
  animateMarquee(textRef.value);
  animateMarquee(infoRef.value);
};

const onMouseLeave = () => {
  resetMarquee(textRef.value);
  resetMarquee(infoRef.value);
  resetTimeout = setTimeout(() => {
    isHovering.value = false;
    resetTimeout = null;
  }, 300);
};
</script>

<template>
  <div
    v-if="item"
    class="border-b border-dashed border-white/[0.07] last:border-0"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div class="flex items-center gap-3 py-2 px-2 rounded-lg">
      <!-- Ícone -->
      <div
        :class="[
          'relative size-10 min-w-10 rounded-lg bg-white/5 ring-1 flex items-center justify-center shrink-0 overflow-hidden',
          imageRingClass,
        ]"
      >
        <img
          v-if="image"
          :src="image"
          :alt="label"
          class="size-full object-contain p-1.5"
          @error="$event.target.style.display = 'none'"
        />
        <Corner
          :class="[
            'absolute bottom-0 right-0 z-0 size-3 opacity-40',
            cornerClass,
          ]"
        />
        <span
          class="absolute bottom-0 right-0 z-10 text-[0.5rem] font-bold leading-none bg-black/60 text-white/90 rounded-tl px-1 py-0.5"
        >
          {{ entry.qty }}x
        </span>
      </div>

      <!-- Nome + info unitária -->
      <div class="flex-1 min-w-0 overflow-hidden">
        <p
          ref="textRef"
          :class="[
            'text-sm font-bold text-white',
            isHovering ? 'whitespace-nowrap' : 'truncate',
          ]"
          >{{ label }}</p
        >
        <p
          ref="infoRef"
          :class="[
            'text-xs text-white/40 mt-0.5 tabular-nums',
            isHovering ? 'whitespace-nowrap' : 'truncate',
          ]"
        >
          {{ theme.currency ?? "R$" }}{{ item.price.toLocaleString("pt-BR") }}
          <span v-if="weight != null" class="text-white/25">
            ·
            {{
              new Intl.NumberFormat("pt-BR", {
                maximumFractionDigits: 3,
              }).format(weight)
            }}
            Kg</span
          >
          <span class="text-white/20"> / unid.</span>
        </p>
      </div>

      <!-- Total + remover -->
      <div class="flex items-center gap-2 shrink-0">
        <div class="text-right">
          <p
            :class="[
              'text-sm font-bold tabular-nums',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          >
            {{ theme.currency ?? "R$" }}{{ total.toLocaleString("pt-BR") }}
          </p>
          <p
            v-if="totalWeight != null"
            class="text-xs text-white/30 mt-0.5 tabular-nums"
          >
            {{
              new Intl.NumberFormat("pt-BR", {
                maximumFractionDigits: 3,
              }).format(totalWeight)
            }}
            Kg
          </p>
        </div>
        <ActionButton type="destroy" @click="shop.removeFromCart(entry.id)" />
      </div>
    </div>
  </div>
</template>
