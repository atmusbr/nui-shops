<script setup>
import { ref, computed } from "vue";
import ShopTooltip from "@components/ShopTooltip.vue";
import AddToCartDialog from "@components/AddToCartDialog.vue";
import Corner from "@icons/Corner.vue";
import Plus from "@icons/Plus.vue";
import StarFilled from "@icons/StarFilled.vue";
import StarEmpty from "@icons/StarEmpty.vue";
import { theme, getItemName, getItemImage, getItemDef } from "@stores/theme";
import { useShopStore } from "@stores/shop";

const props = defineProps({ item: { type: Object, required: true } });
const shop = useShopStore();
const dialogOpen = ref(false);

const isSell = computed(() => shop.mode === "Sell");
const name = computed(() => getItemName(props.item.id));
const image = computed(() => getItemImage(props.item.id));
const def = computed(() => getItemDef(props.item.id));
const rarity = computed(() => def.value?.Rarity ?? null);
const weight = computed(() => def.value?.Weight ?? null);

const imageRingClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "ring-common/25 group-hover/card:ring-common/60 group-hover/card:bg-common/10";
    case "rare":
      return "ring-rare/25 group-hover/card:ring-rare/60 group-hover/card:bg-rare/10";
    case "epic":
      return "ring-epic/25 group-hover/card:ring-epic/60 group-hover/card:bg-epic/10";
    case "legendary":
      return "ring-legendary/25 group-hover/card:ring-legendary/60 group-hover/card:bg-legendary/10";
    default:
      return "ring-white/10 group-hover/card:ring-white/20";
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

const tooltipShow = ref(false);
const tooltipX = ref(0);
const tooltipY = ref(0);
const imageRef = ref(null);

const onImageEnter = () => {
  if (!imageRef.value) return;
  const rect = imageRef.value.getBoundingClientRect();
  tooltipX.value = rect.right;
  tooltipY.value = rect.top;
  tooltipShow.value = true;
};
</script>

<template>
  <div
    class="relative flex gap-3 p-3 rounded-xl ring-1 ring-white/5 bg-white/[0.025] overflow-hidden h-full transition group/card hover:bg-white/[0.04] cursor-pointer"
  >
    <!-- Imagem -->
    <div class="flex flex-col items-center justify-center gap-1 shrink-0">
      <div
        ref="imageRef"
        :class="[
          'relative size-16 min-w-16 rounded-lg bg-white/5 ring-1 flex items-center justify-center overflow-hidden transition cursor-pointer',
          imageRingClass,
        ]"
        @mouseenter="onImageEnter"
        @mouseleave="tooltipShow = false"
      >
        <img
          v-if="image"
          :src="image"
          class="size-full object-contain p-1.5"
          @error="(e) => (e.target.style.display = 'none')"
        />
        <Corner
          :class="[
            'absolute bottom-0 right-0 z-0 size-4 opacity-40 group-hover/card:opacity-80 transition-opacity',
            cornerClass,
          ]"
        />
        <span
          v-if="isSell && item.amount != null"
          class="absolute top-1 left-1 text-[0.5rem] font-bold bg-black/40 text-white/80 rounded px-1 py-0.5 leading-none"
        >
          x{{ item.amount }}
        </span>
      </div>
    </div>

    <!-- Nome + preço + qty + botão -->
    <div
      class="flex gap-2 flex-col justify-between min-w-0 flex-1 self-stretch py-0.5"
    >
      <div>
        <p class="font-semibold text-md truncate">{{ name }}</p>
        <p class="text-xs text-white/40 tabular-nums truncate">
          {{ theme.currency ?? "R$" }}{{ item.price.toLocaleString("pt-BR")
          }}<span v-if="weight != null" class="text-white/25">
            ·
            {{
              new Intl.NumberFormat("pt-BR", {
                maximumFractionDigits: 3,
              }).format(weight)
            }}
            Kg</span
          ><span class="text-white/20"> / unid.</span>
        </p>
      </div>

      <div class="flex items-stretch gap-2">
        <button
          :class="[
            'w-7 h-7 min-w-7 flex items-center justify-center rounded-md transition-colors cursor-pointer shrink-0',
            shop.isFavorite(item.id)
              ? 'text-yellow-400 bg-yellow-400/15 hover:bg-yellow-400/25'
              : 'text-white/30 bg-white/5 hover:text-yellow-400 hover:bg-yellow-400/15',
          ]"
          @click.stop="shop.toggleFavorite(item.id)"
        >
          <StarFilled v-if="shop.isFavorite(item.id)" class="size-3.5" />
          <StarEmpty v-else class="size-3.5" />
        </button>
        <button
          :disabled="isSell && item.amount === 0"
          :class="[
            'flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 text-xs font-medium transition-colors',
            isSell && item.amount === 0
              ? 'opacity-40 cursor-not-allowed bg-white/10 text-white/40'
              : theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300 cursor-pointer'
                : 'bg-main text-mainText hover:bg-mainHover cursor-pointer',
          ]"
          @click.stop="isSell && item.amount === 0 ? null : (dialogOpen = true)"
        >
          <Plus class="size-3.5" />
          <span>Adicionar</span>
        </button>
      </div>
    </div>
  </div>

  <ShopTooltip
    :item-id="item.id"
    :price="item.price"
    :show="tooltipShow"
    :x="tooltipX"
    :y="tooltipY"
  />

  <AddToCartDialog
    :item="dialogOpen ? item : null"
    @close="dialogOpen = false"
  />
</template>
