/**
 * Estado reativo do painel de administração (Lojas/Pontos). Singleton simples, no mesmo padrão de
 * theme.js e notifications.js — sem Pinia. A Pinia do projeto atende só a tela de compra do
 * jogador (stores/shop.js e stores/settings.js); o painel não precisa de devtools nem de
 * hidratação e ganha em ser um `reactive` que as telas leem e mutam direto, sem prop-drilling de
 * listas grandes.
 *
 * AdminPanel.vue escreve aqui a partir dos eventos NUI; ShopsScreen/LocationsScreen leem.
 */
import { reactive } from "vue";

export const admin = reactive({
  isOpen: false,
  screen: "stores", // 'stores' | 'locations'
  stores: [],
  locations: [],
  settings: { BlockWanted: true, BlockDebt: true },
  pendingStoreForm: null,
  pendingLocationForm: null,
  // Contador, não booleano, para suportar dialogs aninhados (o de adicionar usuário abre sobre o
  // formulário da loja): o Escape só fecha o painel quando nenhum filho está aberto.
  openDialogs: 0,
});

export function pushDialog() {
  admin.openDialogs += 1;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}

/** Lojas ordenadas por nome; `merge` preserva campos que o broadcast não trouxe. */
export function upsertStore(store, merge = false) {
  if (!store?.Name) return;

  const index = admin.stores.findIndex((entry) => entry.Name === store.Name);
  if (index === -1) {
    admin.stores.push(store);
  } else {
    admin.stores.splice(index, 1, merge ? { ...admin.stores[index], ...store } : store);
  }

  admin.stores.sort((a, b) => a.Name.localeCompare(b.Name));
}

export function removeStoreLocal(name) {
  const index = admin.stores.findIndex((entry) => entry.Name === name);
  if (index !== -1) admin.stores.splice(index, 1);
}

export function upsertLocation(location, merge = false) {
  if (!location?.Id) return;

  const index = admin.locations.findIndex((entry) => entry.Id === location.Id);
  if (index === -1) {
    admin.locations.push(location);
  } else {
    admin.locations.splice(index, 1, merge ? { ...admin.locations[index], ...location } : location);
  }

  admin.locations.sort((a, b) => a.Id - b.Id);
}

export function removeLocationLocal(id) {
  const index = admin.locations.findIndex((entry) => entry.Id === id);
  if (index !== -1) admin.locations.splice(index, 1);
}

/** Quantos pontos apontam para uma loja — usado na lista e na recusa de exclusão. */
export function locationCountOf(name) {
  return admin.locations.filter((entry) => entry.StoreName === name).length;
}
