<script setup>
/**
 * Tela "Pontos" do painel admin: lista + formulário simples (ponto não tem sub-abas). A Loja é um
 * Dropdown fechado sobre as já cadastradas, sem criar-livre — um ponto não existe sem uma loja.
 *
 * Nem toda loja tem ponto: as 9 abertas por ped (Coffee, Soda, Hotdog...) vivem só pelo nome,
 * disparadas pelo resource `atmus`. Por isso a tela de Lojas é a principal, e esta é a dos
 * endereços físicos.
 */
import { computed, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import Checkbox from "@components/Checkbox.vue";
import SearchInput from "@components/SearchInput.vue";
import Dropdown from "@components/Dropdown.vue";
import Dialog from "@components/Dialog.vue";
import Container from "@components/Container.vue";
import ActionButton from "@components/ActionButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import MapPin from "@icons/MapPin.vue";
import Basket from "@icons/Basket.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, upsertLocation, removeLocationLocal, pushDialog, popDialog } from "@stores/admin";

const TABS = [
  { key: "stores", label: "Lojas", icon: Basket },
  { key: "locations", label: "Pontos", icon: MapPin },
];

const newForm = () => ({
  Id: null,
  StoreName: "",
  Name: "",
  Coords: null,
  Route: "",
  Sound: false,
  ShowDistance: 5.0,
  ExpandDistance: 2.0,
  Enabled: true,
});

const editing = ref(false);
const selectedId = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const formKey = ref(0);

const sortedStores = computed(() =>
  [...admin.stores].sort((a, b) => (a.Title || a.Name).localeCompare(b.Title || b.Name)),
);

function storeTitle(name) {
  const store = admin.stores.find((item) => item.Name === name);
  return store ? store.Title || store.Name : name;
}

const filteredLocations = computed(() => {
  const q = search.value.toLowerCase().trim();
  return admin.locations.filter(
    (location) =>
      !q ||
      String(location.Name || "").toLowerCase().includes(q) ||
      storeTitle(location.StoreName).toLowerCase().includes(q) ||
      location.StoreName.toLowerCase().includes(q) ||
      String(location.Id).includes(q),
  );
});

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Coords: value?.Coords ? { ...value.Coords } : null,
    // Route vem null do banco quando é "todos os buckets"; no input isso tem que ser string vazia.
    Route: value?.Route ?? "",
    Name: value?.Name ?? "",
  });
  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedId.value = undefined;
  editing.value = false;
}

async function selectZone() {
  // Fecha a NUI e entra em modo de posicionamento; o client reabre via AdminOpen{ Form } quando o
  // admin escolhe o ponto (ou cancela), com o rascunho intacto.
  await fetchNui("SelectLocationPoint", JSON.parse(JSON.stringify(form)));
}

async function save() {
  if (!form.StoreName) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione a Loja deste ponto." });
    return;
  }
  if (!form.Coords) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione a localização do ponto no mapa." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveLocation", JSON.parse(JSON.stringify(form)));
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    upsertLocation(response.Location);
    setForm(response.Location);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeLocation() {
  if (!form.Id) return;
  deleting.value = true;
  try {
    const ok = await fetchNui("DeleteLocation", { Id: form.Id });
    if (!ok) {
      notify({ type: "vermelho", title: "Atenção", text: "Não foi possível excluir o ponto." });
      return;
    }
    removeLocationLocal(form.Id);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Ponto excluído." });
  } finally {
    deleting.value = false;
  }
}

async function goToLocation() {
  if (!form.Id) return;
  const ok = await fetchNui("GoToLocation", { Id: form.Id });
  if (!ok) notify({ type: "vermelho", title: "Atenção", text: "Não foi possível localizar o ponto." });
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingLocationForm,
  (value) => {
    if (value) setForm(value);
  },
  { immediate: true },
);
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
              theme.grayscale
                ? 'bg-white/10 text-white ring-white/20'
                : 'bg-main/10 text-main ring-main/20',
            ]"
          >
            <Basket class="size-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg font-bold leading-4">LOJAS</h1>
            <span class="text-xs text-white/40 font-bold leading-4">
              PAINEL ADMINISTRATIVO
            </span>
          </div>
        </div>
        <ActionButton
          type="primary"
          size="md"
          :icon="SettingsIcon"
          tooltip="Configurações"
          @click="showSettings = true"
        />
      </div>

      <SearchInput v-model="search" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty
          v-if="filteredLocations.length === 0"
          text="Nenhum ponto encontrado. Crie um novo."
        />
        <div v-else class="space-y-2">
          <button
            v-for="location in filteredLocations"
            :key="location.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === location.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
              !location.Enabled && selectedId !== location.Id ? 'opacity-40' : '',
            ]"
            :disabled="selectedId === location.Id"
            @click="setForm(location)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-0.5">
              <p class="truncate">{{ location.Name || storeTitle(location.StoreName) }}</p>
              <p class="text-xs opacity-50">
                #{{ String(location.Id).padStart(3, "0") }} · {{ location.StoreName }}
              </p>
            </span>
            <span
              v-if="!location.Enabled"
              class="shrink-0 text-[0.65rem] font-bold py-0.5 px-1.5 rounded bg-white/10"
            >
              OFF
            </span>
          </button>
        </div>
      </div>
      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="setForm()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ form.Id ? `PONTO #${String(form.Id).padStart(3, "0")}` : "NOVO PONTO" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? form.Name || storeTitle(form.StoreName) : "Criar ponto" }}
          </h2>
          <p class="text-white/40 text-sm">
            Onde a loja abre no mundo, e com que alcance o aviso aparece.
          </p>
        </div>
        <div v-else />

        <nav class="flex items-center gap-2 shrink-0">
          <button
            v-for="tab in TABS"
            :key="tab.key"
            type="button"
            :class="[
              'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
              admin.screen === tab.key
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
            ]"
            @click="admin.screen = tab.key"
          >
            <component :is="tab.icon" class="size-4 min-w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </nav>
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div
          v-if="editing"
          :key="formKey"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-6">
            <div class="relative">
              <Dropdown>
                <template #trigger="{ isOpen }">
                  <Container
                    :class="[
                      'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
                      isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
                    ]"
                  >
                    <label class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none">
                      Loja
                    </label>
                    <div class="flex items-center gap-2">
                      <p class="flex-1 truncate">
                        {{ form.StoreName ? storeTitle(form.StoreName) : "Selecione uma Loja" }}
                      </p>
                      <ChevronDown class="text-white/50 size-4 min-w-4" />
                    </div>
                  </Container>
                </template>
                <template #content="{ close: closeDropdown }">
                  <div class="bg-from ring-1 p-2 ring-white/5 space-y-0.5 rounded-lg mt-1 max-h-56 overflow-hidden overflow-y-auto scrollbar-hide">
                    <Empty v-if="sortedStores.length === 0" text="Nenhuma Loja cadastrada ainda." />
                    <button
                      v-for="store in sortedStores"
                      :key="store.Name"
                      type="button"
                      :class="[
                        'w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm',
                        form.StoreName === store.Name
                          ? theme.grayscale
                            ? 'bg-white text-from ring-white'
                            : 'bg-main text-mainText ring-main'
                          : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white',
                      ]"
                      @click="
                        () => {
                          form.StoreName = store.Name;
                          closeDropdown();
                        }
                      "
                    >
                      {{ store.Title || store.Name }}
                    </button>
                  </div>
                </template>
              </Dropdown>
            </div>

            <Input
              v-model="form.Name"
              label="Nome exibido (opcional)"
              placeholder="Ex.: Loja de Departamento"
            />

            <div class="grid grid-cols-3 gap-3">
              <Input v-model="form.ShowDistance" label="Distância do aviso" number step="0.1" />
              <Input v-model="form.ExpandDistance" label="Distância de uso" number step="0.1" />
              <Input v-model="form.Route" label="Bucket (vazio = todos)" number step="1" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <Checkbox v-model="form.Sound" label="Tocar som ao abrir" />
              <Checkbox v-model="form.Enabled" label="Ponto ativo" />
            </div>

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">Localização</p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="selectZone"
              >
                <MapPin class="size-4 min-w-4" />
                <span>{{ form.Coords ? "Reposicionar no mapa" : "Selecionar no mapa" }}</span>
              </button>
            </div>
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <span class="text-sm text-white/70">
                <template v-if="form.Coords">
                  {{ Number(form.Coords.x).toFixed(2) }}, {{ Number(form.Coords.y).toFixed(2) }},
                  {{ Number(form.Coords.z).toFixed(2) }}
                </template>
                <template v-else>
                  <span class="text-white/40">Localização não definida.</span>
                </template>
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
                @click="showDelete = true"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="goToLocation"
              >
                <MapPin class="size-4 min-w-4" />
                <span>Ir até o local</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                :disabled="saving"
                @click="save"
              >
                {{ saving ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione um ponto na lista para editar ou crie um novo.">
            <button
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="setForm()"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar</span>
            </button>
          </Empty>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir ponto"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="removeLocation"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir o ponto #{{ String(form.Id).padStart(3, "0") }}? Ele some do mundo imediatamente
        para todos os jogadores. A Loja e os preços continuam existindo — para desligar
        temporariamente, prefira desmarcar "Ponto ativo".
      </p>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
