<script setup>
/**
 * Configurações globais do resource. Dialog, e não tela cheia, porque são duas chaves — abrir uma
 * terceira aba para elas seria mais navegação do que conteúdo.
 *
 * As duas eram política cravada no código (`exports.hud:Wanted()` no cliente e o par
 * CheckTaxes/CheckFines no servidor). Não são knob inventado: existem para o comportamento deixar
 * de exigir deploy.
 */
import { reactive, ref, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Checkbox from "@components/Checkbox.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { admin } from "@stores/admin";

const props = defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(["close"]);

const saving = ref(false);
const form = reactive({ BlockWanted: true, BlockDebt: true });

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    form.BlockWanted = admin.settings.BlockWanted !== false;
    form.BlockDebt = admin.settings.BlockDebt !== false;
  },
  { immediate: true },
);

async function save() {
  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", { ...form });
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    admin.settings = response.Settings;
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="SettingsIcon"
    confirm-text="Salvar"
    :loading="saving"
    width="w-[32rem]"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <div class="space-y-1.5">
        <Checkbox v-model="form.BlockWanted" label="Bloquear quem está procurado" />
        <p class="text-xs text-white/40 pl-8">
          Com nível de procurado, nenhuma loja abre.
        </p>
      </div>

      <div class="space-y-1.5">
        <Checkbox v-model="form.BlockDebt" label="Bloquear quem tem dívidas" />
        <p class="text-xs text-white/40 pl-8">
          Impostos ou multas em aberto impedem comprar. Lojas marcadas como
          <b>"Permitir com dívidas"</b> escapam desta regra — é o que mantém aberta a loja onde a
          dívida é quitada.
        </p>
      </div>
    </div>
  </Dialog>
</template>
