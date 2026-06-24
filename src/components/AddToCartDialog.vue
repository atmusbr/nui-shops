<script setup>
import { ref, computed, watch } from "vue";
import { vMaska } from "maska/vue";
import Dialog from "@components/Dialog.vue";
import Corner from "@icons/Corner.vue";
import Minus from "@icons/Minus.vue";
import Plus from "@icons/Plus.vue";
import Cart from "@icons/Cart.vue";
import { theme, getItemName, getItemImage, getItemDef } from "@stores/theme";
import { useShopStore } from "@stores/shop";

const props = defineProps({
  item: { type: Object, default: null },
});

const emit = defineEmits(["close"]);

const shop = useShopStore();
const quantity = ref(1);

const show = computed(() => !!props.item);
const isSell = computed(() => shop.mode === "Sell");
const def = computed(() => getItemDef(props.item?.id));
const rarity = computed(() => def.value?.Rarity ?? null);
const weight = computed(() => def.value?.Weight ?? null);
const maxQty = computed(() =>
  isSell.value ? (props.item?.amount ?? 100) : 100,
);

const totalPrice = computed(() => (props.item?.price ?? 0) * quantity.value);
const totalWeight = computed(() =>
  weight.value != null ? weight.value * quantity.value : null,
);

const imageRingClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "ring-common/25 bg-common/10";
    case "rare":
      return "ring-rare/25 bg-rare/10";
    case "epic":
      return "ring-epic/25 bg-epic/10";
    case "legendary":
      return "ring-legendary/25 bg-legendary/10";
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

watch(
  () => props.item,
  (val) => {
    if (val) quantity.value = 1;
  },
);

const decrement = () => {
  if (quantity.value > 1) quantity.value--;
};
const increment = () => {
  if (quantity.value < maxQty.value) quantity.value++;
};

const confirm = () => {
  shop.addToCartWithQty(props.item.id, quantity.value);
  emit("close");
};
</script>

<template>
  <Dialog
    :show="show"
    :icon="Cart"
    :title="isSell ? 'Vender item' : 'Adicionar ao carrinho'"
    :confirm-text="isSell ? 'Vender' : 'Adicionar'"
    @close="emit('close')"
    @confirm="confirm"
  >
    <!-- Preview do item -->
    <div class="flex items-start gap-4 mb-6">
      <div
        :class="[
          'relative size-28 min-w-28 rounded-xl bg-white/5 ring-1 flex items-center justify-center overflow-hidden',
          imageRingClass,
        ]"
      >
        <img
          v-if="getItemImage(item?.id)"
          :src="getItemImage(item?.id)"
          class="size-full object-contain p-5"
          @error="(e) => (e.target.style.display = 'none')"
        />
        <Corner
          :class="[
            'absolute bottom-0 right-0 z-0 size-6 opacity-60',
            cornerClass,
          ]"
        />
      </div>
      <div class="h-28 flex flex-col justify-center min-w-0 flex-1 gap-1.5">
        <p class="font-bold text-lg leading-tight">{{
          getItemName(item?.id)
        }}</p>
        <p
          v-if="def?.Description"
          class="text-sm text-white/50 line-clamp-2"
          v-html="def.Description"
        />
        <div class="flex flex-col gap-0.5 mt-auto">
          <p class="text-sm tabular-nums">
            <span class="text-white/40">Preço: </span>
            <span
              :class="
                theme.grayscale
                  ? 'text-white font-semibold'
                  : 'text-main font-semibold'
              "
            >
              {{ theme.currency ?? "R$"
              }}{{ (item?.price ?? 0).toLocaleString("pt-BR") }}
            </span>
            <span class="text-white/30 text-xs"> / unid.</span>
          </p>
          <p v-if="weight != null" class="text-sm text-white/40 tabular-nums">
            Peso:
            <span class="text-white/60 font-medium"
              >{{
                new Intl.NumberFormat("pt-BR", {
                  maximumFractionDigits: 3,
                }).format(weight)
              }}
              Kg</span
            >
            <span class="text-white/30 text-xs"> / unid.</span>
          </p>
        </div>
      </div>
    </div>

    <!-- Seletor de quantidade -->
    <div class="flex items-center bg-white/5 rounded-lg overflow-hidden mb-4">
      <button
        class="px-5 py-3.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        :disabled="quantity <= 1"
        @click="decrement"
      >
        <Minus class="size-4" />
      </button>
      <input
        type="text"
        inputmode="numeric"
        v-maska="'#########'"
        :value="quantity"
        @maska="
          (e) => {
            const v = parseInt(e.detail.unmasked);
            quantity = !v || v < 1 ? 1 : v > maxQty ? maxQty : v;
          }
        "
        @blur="
          () => {
            if (!quantity || quantity < 1) quantity = 1;
          }
        "
        class="flex-1 w-0 text-center font-bold text-lg bg-transparent outline-none"
      />
      <button
        class="px-5 py-3.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        :disabled="quantity >= maxQty"
        @click="increment"
      >
        <Plus class="size-4" />
      </button>
    </div>

    <!-- Totais -->
    <div class="flex items-center justify-between text-sm text-white/40 px-1">
      <div class="flex items-center gap-1.5 tabular-nums">
        <span>Total:</span>
        <span
          :class="
            theme.grayscale ? 'text-white font-bold' : 'text-main font-bold'
          "
        >
          {{ theme.currency ?? "R$" }}{{ totalPrice.toLocaleString("pt-BR") }}
        </span>
      </div>
      <div
        v-if="totalWeight != null"
        class="flex items-center gap-1.5 tabular-nums"
      >
        <span>Peso total:</span>
        <span class="text-white/60 font-medium">
          {{
            new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(
              totalWeight,
            )
          }}
          Kg
        </span>
      </div>
    </div>
  </Dialog>
</template>
