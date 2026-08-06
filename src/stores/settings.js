import { defineStore } from "pinia";
import { ref } from "vue";
import fetchNui from "@utils/fetchNui";

/**
 * Estado da tela de compra do jogador:
 *   - `display` → controla a montagem da UI (toggle via evento NUI).
 *   - `close`   → fecha a UI (chama o callback "Close" no client).
 *
 * O `searchUser` que vinha do template foi removido: apontava para um callback "SearchUser" que
 * não existe em client/core.lua, então qualquer <Select> com busca remota quebrava ao ser usado.
 * O painel administrativo tem estado próprio em @stores/admin.
 */
export const useSettingsStore = defineStore("settings", () => {
  const display = ref(false);

  return {
    display,
    close: () => {
      fetchNui("Close");
      display.value = false;
    },
  };
});
