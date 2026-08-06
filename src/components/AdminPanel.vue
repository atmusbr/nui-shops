<script setup>
/**
 * Casca do painel administrativo (Lojas/Pontos). Irmão do fluxo do jogador em App.vue — nunca
 * entra no <router-view>, tem overlay próprio e não depende do settings.display da tela de compra.
 *
 * Sem faixa de topo compartilhada: cada tela cheia (ShopsScreen/LocationsScreen) desenha o próprio
 * cabeçalho e a própria navegação. Configurações globais não são uma tela — são um SettingsDialog
 * aberto pela engrenagem no cabeçalho.
 *
 * O tema é registrado no App.vue, que já roda; registrar de novo aqui só duplicaria o fetch.
 */
import { theme } from "@stores/theme";
import {
  admin,
  upsertStore,
  removeStoreLocal,
  upsertLocation,
  removeLocationLocal,
} from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import fetchNui from "@utils/fetchNui";
import Scribble from "@icons/Scribble.vue";
import ShopsScreen from "@components/ShopsScreen.vue";
import LocationsScreen from "@components/LocationsScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  admin.stores = payload?.Stores || [];
  admin.locations = payload?.Locations || [];
  admin.settings = payload?.Settings || { BlockWanted: true, BlockDebt: true };
  admin.pendingStoreForm = null;
  admin.pendingLocationForm = null;

  // O Form volta preenchido quando a NUI foi fechada para o admin mirar um ponto no mundo.
  // `Coords` só existe em ponto, então serve de discriminador sem ambiguidade.
  if (payload?.Form) {
    if ("Coords" in payload.Form) {
      admin.screen = "locations";
      admin.pendingLocationForm = payload.Form;
    } else {
      admin.screen = "stores";
      admin.pendingStoreForm = payload.Form;
    }
  } else if (admin.screen === "locations" && admin.locations.length) {
    admin.pendingLocationForm = admin.locations[0];
  } else if (admin.screen === "stores" && admin.stores.length) {
    admin.pendingStoreForm = admin.stores[0];
  }

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

// Chegam por broadcast, então o painel de quem não salvou também acompanha.
useNuiEvent("StoreUpdated", (store) => upsertStore(store, true));
useNuiEvent("StoreRemoved", (name) => removeStoreLocal(name));
useNuiEvent("LocationUpdated", (location) => upsertLocation(location, true));
useNuiEvent("LocationRemoved", (id) => removeLocationLocal(id));

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local (excluir, adicionar usuário) — esse é fechado
  // pelo X ou por clique fora.
  if (admin.isOpen && admin.openDialogs === 0) close();
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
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
          />
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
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
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10"
      >
        <ShopsScreen v-if="admin.screen === 'stores'" />
        <LocationsScreen v-else />
      </div>
    </Transition>
  </div>
</template>
