<script setup>
import { ref, computed, watch, nextTick, reactive } from "vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { Mousewheel } from "swiper/modules";
import "swiper/css";
import { useShopStore } from "@stores/shop";
import { useSettingsStore } from "@stores/settings";
import { theme, getItemName, getItemDef } from "@stores/theme";
import ProductCard from "@components/ProductCard.vue";
import CartItem from "@components/CartItem.vue";
import PageTitle from "@components/PageTitle.vue";
import Card from "@components/Card.vue";
import Container from "@components/Container.vue";
import Dropdown from "@components/Dropdown.vue";
import Empty from "@components/Empty.vue";
import Basket from "@icons/Basket.vue";
import Search from "@icons/Search.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import Trash from "@/icons/Trash.vue";

const shop = useShopStore();
const settings = useSettingsStore();
const confirming = ref(false);
const search = ref("");
const categoryFilter = ref("all");
const swiperRef = ref(null);
const cartItemRefs = reactive({});

const isSell = computed(() => shop.mode === "Sell");
const confirmText = computed(() =>
  confirming.value ? "Processando..." : isSell.value ? "Venda" : "Compra",
);

// A categoria vem do campo `Type` do item no vRP ("Consumível", "Armamento", "Munição"...), que
// chega de graça em Theme.items. O código lia `Categoria`, campo que não existe em Item.lua — por
// isso o filtro só mostrava "Todos" e "Favoritos".
const categoryOptions = computed(() => {
  const seen = new Set();
  const cats = [];
  for (const item of shop.items) {
    const cat = getItemDef(item.id)?.Type;
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      cats.push(cat);
    }
  }
  return [
    { Value: "all", Label: "Todos" },
    { Value: "favorites", Label: "Favoritos" },
    ...cats.sort().map((c) => ({ Value: c, Label: c })),
  ];
});

const filteredItems = computed(() => {
  const q = search.value.trim().toLowerCase();
  return shop.items.filter((item) => {
    if (q) {
      const matchesKey = item.id.toLowerCase().includes(q);
      const matchesName = getItemName(item.id).toLowerCase().includes(q);
      if (!matchesKey && !matchesName) return false;
    }
    if (categoryFilter.value === "favorites") {
      if (!shop.isFavorite(item.id)) return false;
    } else if (categoryFilter.value !== "all") {
      const cat = getItemDef(item.id)?.Type;
      if (cat !== categoryFilter.value) return false;
    }
    return true;
  });
});

const PAGE_SIZE = 15;
const pages = computed(() => {
  const all = filteredItems.value;
  const chunks = [];
  for (let i = 0; i < all.length; i += PAGE_SIZE)
    chunks.push(all.slice(i, i + PAGE_SIZE));
  return chunks.length ? chunks : [[]];
});

watch([search, categoryFilter], () => {
  swiperRef.value?.slideTo(0, 0);
});

watch(
  () => shop.cartUpdate,
  async ({ id }) => {
    if (!id) return;
    await nextTick();
    const el = cartItemRefs[id]?.$el;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    el.classList.remove("cart-flash");
    void el.offsetHeight;
    el.classList.add("cart-flash");
    setTimeout(() => el.classList.remove("cart-flash"), 1000);
  },
  { deep: true },
);

async function handleConfirm() {
  if (!shop.cart.length || confirming.value) return;
  confirming.value = true;
  try {
    const success = await shop.purchase();
    if (success) {
      settings.close();
    }
  } finally {
    confirming.value = false;
  }
}
</script>

<template>
  <div class="size-full flex flex-col gap-6">
    <!-- Header -->
    <PageTitle :icon="Basket" :title="shop.left">
      <div
        v-if="shop.canToggle"
        class="flex items-stretch gap-0 rounded-lg overflow-hidden ring-1 ring-white/10 text-xs font-medium"
      >
        <button
          :class="[
            'px-4 py-1.5 transition-colors cursor-pointer',
            !isSell
              ? theme.grayscale
                ? 'bg-white text-from'
                : 'bg-main text-mainText'
              : 'text-white/50 hover:text-white hover:bg-white/5',
          ]"
          @click="shop.setMode('Buy')"
          >Comprar</button
        >
        <div class="w-px bg-white/10 self-stretch" />
        <button
          :class="[
            'px-4 py-1.5 transition-colors cursor-pointer',
            isSell
              ? theme.grayscale
                ? 'bg-white text-from'
                : 'bg-main text-mainText'
              : 'text-white/50 hover:text-white hover:bg-white/5',
          ]"
          @click="shop.setMode('Sell')"
          >Vender</button
        >
      </div>
    </PageTitle>

    <!-- Main content -->
    <div class="flex flex-1 gap-4 min-h-0">
      <!-- Products panel -->
      <div class="flex-1 overflow-hidden flex flex-col gap-4">
        <!-- Search + Filter -->
        <div class="flex items-center gap-2 shrink-0">
          <div class="relative flex-1">
            <Search
              class="absolute top-1/2 right-4 -translate-y-1/2 size-4 text-white/50 pointer-events-none"
            />
            <input
              v-model="search"
              type="text"
              placeholder="Pesquisar..."
              :class="[
                'relative z-10 w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-2 pl-4 pr-12 transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
            />
          </div>
          <div class="w-44 shrink-0">
            <Dropdown>
              <template #trigger="{ isOpen }">
                <Container
                  :class="[
                    'flex items-center transition py-2 px-4',
                    isOpen
                      ? theme.grayscale
                        ? '!ring-white'
                        : '!ring-main'
                      : '',
                  ]"
                >
                  <p class="flex-1 truncate">{{
                    categoryOptions.find((o) => o.Value === categoryFilter)
                      ?.Label
                  }}</p>
                  <ChevronDown class="text-white/50 size-4 min-w-4" />
                </Container>
              </template>
              <template #content="{ close }">
                <div
                  class="bg-from ring-1 p-2 ring-white/5 after:absolute after:top-0 after:left-0 after:w-full after:h-full after:bg-white/[0.025] after:z-0 space-y-0.5 rounded-lg mt-1"
                >
                  <button
                    v-for="opt in categoryOptions"
                    :key="opt.Value"
                    :class="[
                      'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm',
                      categoryFilter === opt.Value
                        ? theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main text-mainText ring-main'
                        : theme.grayscale
                          ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                    ]"
                    @click="
                      () => {
                        categoryFilter = opt.Value;
                        close();
                      }
                    "
                  >
                    {{ opt.Label }}
                  </button>
                </div>
              </template>
            </Dropdown>
          </div>
        </div>

        <!-- Slider paginado -->
        <div class="flex-1 overflow-hidden">
          <Swiper
            v-if="filteredItems.length > 0"
            class="size-full"
            :modules="[Mousewheel]"
            :slides-per-view="1"
            :mousewheel="true"
            @swiper="(s) => (swiperRef = s)"
          >
            <SwiperSlide v-for="(page, i) in pages" :key="i" class="h-full">
              <div class="grid grid-cols-3 gap-2 content-start p-0.5">
                <ProductCard v-for="item in page" :key="item.id" :item="item" />
              </div>
            </SwiperSlide>
          </Swiper>
          <Empty
            v-else
            :text="
              search
                ? 'Nenhum resultado encontrado.'
                : 'Nenhum item disponível.'
            "
          />
        </div>
      </div>

      <!-- Cart panel -->
      <Card class="w-[22rem] shrink-0 flex flex-col p-6 px-4 space-y-4">
        <div class="flex items-center justify-between px-2">
          <p class="font-bold text-lg">{{ shop.right }}</p>
          <Container class="py-1.5 px-3 text-sm whitespace-nowrap">
            {{ shop.cart.length }}
          </Container>
        </div>

        <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
          <div
            v-if="!shop.cart.length"
            class="h-full flex flex-col items-center justify-center gap-3 text-white/20"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-12 h-12"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path
                d="M5.64 5.64L18.36 18.36"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <span class="text-sm">{{
              isSell ? "Sua cesta está vazia." : "Seu carrinho está vazio."
            }}</span>
          </div>
          <div v-else>
            <CartItem
              v-for="entry in shop.cart"
              :key="entry.id"
              :entry="entry"
              :ref="
                (c) => {
                  if (c) cartItemRefs[entry.id] = c;
                  else delete cartItemRefs[entry.id];
                }
              "
            />
          </div>
        </div>

        <!-- Footer -->
        <div class="shrink-0 pt-4 px-2 border-t border-white/[0.06]">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-sm text-white/40">Total</span>
            <div class="flex-1 border-t border-dashed border-white/10" />
            <span
              :class="[
                'text-base font-bold',
                theme.grayscale ? 'text-white' : 'text-white',
              ]"
            >
              {{ theme.currency ?? "R$"
              }}{{ shop.cartTotal.toLocaleString("pt-BR") }}
            </span>
          </div>
          <div class="flex items-center gap-2 mb-4">
            <span class="text-xs text-white/30">Peso total</span>
            <div class="flex-1 border-t border-dashed border-white/[0.06]" />
            <span class="text-xs text-white/40 font-medium tabular-nums">
              {{
                new Intl.NumberFormat("pt-BR", {
                  maximumFractionDigits: 3,
                }).format(shop.cartTotalWeight)
              }}
              Kg
            </span>
          </div>
          <div class="flex gap-2">
            <button
              v-tooltip="'Limpar'"
              @click="shop.clearCart()"
              class="size-9 rounded-md flex items-center justify-center bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            >
              <Trash class="size-4" />
            </button>
            <button
              @click="handleConfirm()"
              :disabled="!shop.cart.length || confirming"
              :class="[
                'flex-1 py-2.5 rounded-lg text-[0.65rem] font-bold uppercase tracking-widest transition-colors',
                !shop.cart.length || confirming
                  ? 'opacity-50 cursor-not-allowed'
                  : 'cursor-pointer',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-200'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
            >
              Finalizar {{ confirmText }}
            </button>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>
