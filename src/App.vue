<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import registerTheme from "@utils/registerTheme";
import { useSettingsStore } from "@stores/settings";
import { useShopStore } from "@stores/shop";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import Toasts from "@components/Toasts.vue";
import AdminPanel from "@components/AdminPanel.vue";
import Scribble from "./icons/Scribble.vue";

const router = useRouter();
const settings = useSettingsStore();
const shop = useShopStore();

useNuiEvent("Open", (payload) => {
  if (payload) shop.open(payload);
  router.push({ name: "Home" });
  settings.display = true;
});

useNuiEvent("Close", () => {
  settings.display = false;
});

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload ?? {};
  notify({ type: Type, title: Title, text: Message });
});

useKeyboard("Escape", () => {
  if (settings.display) settings.close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    items: { variable: "items", default: {} },
    // `groups` alimenta a aba de permissões do painel. Registrado só aqui, e não também no
    // AdminPanel, para não disparar dois fetch do mesmo Theme.
    groups: { variable: "groups", default: {} },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <!-- Fundo decorativo (padrão bank) -->
    <Transition name="fade">
      <div
        v-if="settings.display"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
        </div>
      </div>
    </Transition>

    <!-- Card principal (padrão bank) -->
    <Transition name="zoom">
      <div
        v-if="settings.display"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex flex-col gap-10 bg-from/90 ring-1 ring-white/10"
      >
        <div class="relative flex-1 overflow-hidden">
          <router-view v-slot="{ Component }">
            <Transition name="fade">
              <component
                :is="Component"
                class="absolute top-0 left-0 size-full"
              />
            </Transition>
          </router-view>
        </div>
      </div>
    </Transition>

    <!-- Painel administrativo (Lojas/Pontos). Irmão do fluxo do jogador: nunca entra no
         router-view, cuida da própria visibilidade por AdminOpen/AdminClose e não depende do
         settings.display da tela de compra. -->
    <AdminPanel />

    <Toasts />
  </div>
</template>
