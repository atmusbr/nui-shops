<script setup>
/**
 * Tela "Lojas" do painel admin: lista + formulário com sub-abas
 * (Configuração / Itens / Grupos / Usuários).
 *
 * A aba Itens é uma tabela inline editável, e não um dialog por linha como o RecipeDialog do
 * crafting: a Clandestine tem 36 itens, e revisar preços abrindo e fechando 36 dialogs não é
 * revisar preços. Tudo é rascunho local (`form.Items`), persistido só no Salvar da Loja.
 */
import { computed, nextTick, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import Checkbox from "@components/Checkbox.vue";
import SearchInput from "@components/SearchInput.vue";
import Dropdown from "@components/Dropdown.vue";
import Dialog from "@components/Dialog.vue";
import Container from "@components/Container.vue";
import ActionButton from "@components/ActionButton.vue";
import ItemSelect from "@components/ItemSelect.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import MapPin from "@icons/MapPin.vue";
import Basket from "@icons/Basket.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Check from "@icons/Check.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme, itemCatalog, getItemName, getItemImage, groupName } from "@stores/theme";
import {
  admin,
  upsertStore,
  removeStoreLocal,
  locationCountOf,
  pushDialog,
  popDialog,
} from "@stores/admin";

const TABS = [
  { key: "stores", label: "Lojas", icon: Basket },
  { key: "locations", label: "Pontos", icon: MapPin },
];

const MODES = [
  { key: "Buy", label: "Vende ao jogador" },
  { key: "Sell", label: "Compra do jogador" },
];

const TYPES = [
  { key: "Cash", label: "Dinheiro" },
  { key: "Consume", label: "Item" },
  { key: "Gemstone", label: "Diamantes" },
];

const newForm = () => ({
  Id: null,
  Name: "",
  Title: "",
  Mode: "Buy",
  Type: "Cash",
  Item: "",
  Route: "",
  Items: [],
  Groups: [],
  Passports: [],
  IgnoreDebt: false,
  Enabled: true,
});

const editing = ref(false);
const selectedName = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const showAddUser = ref(false);
const addingUser = ref(false);
const passport = ref("");
const activeTab = ref("config");
const itemSearch = ref("");
const groupSearch = ref("");
const passportSearch = ref("");
const formKey = ref(0);
const priceRefs = ref({});

const tabs = computed(() => [
  { key: "config", label: "Configuração" },
  { key: "items", label: "Itens", count: form.Items.length },
  { key: "groups", label: "Grupos", count: form.Groups.length },
  { key: "users", label: "Usuários", count: form.Passports.length },
]);

const filteredStores = computed(() => {
  const q = search.value.toLowerCase().trim();
  return admin.stores.filter(
    (store) =>
      !q ||
      store.Name.toLowerCase().includes(q) ||
      String(store.Title || "").toLowerCase().includes(q),
  );
});

// Mantém o índice original ao filtrar: sem isso, remover uma linha com a busca ativa apagaria
// outra — `splice(indiceDoFiltro)` não é `splice(indiceDoArray)`.
const filteredItems = computed(() => {
  const q = itemSearch.value.toLowerCase().trim();
  return form.Items.map((item, index) => ({ item, index })).filter(
    ({ item }) =>
      !q ||
      item.Item.toLowerCase().includes(q) ||
      getItemName(item.Item).toLowerCase().includes(q),
  );
});

// O catálogo tem ~790 itens; tirar os que a loja já tem evita duplicar linha para a mesma chave.
const availableCatalog = computed(() =>
  itemCatalog.value.filter((entry) => !form.Items.some((item) => item.Item === entry.Item)),
);

const allGroups = computed(() =>
  Object.keys(theme.value.groups || {}).sort((a, b) =>
    groupName(a).toLowerCase().localeCompare(groupName(b).toLowerCase()),
  ),
);

const filteredGroups = computed(() => {
  const q = groupSearch.value.toLowerCase().trim();
  return allGroups.value.filter(
    (group) => !q || group.toLowerCase().includes(q) || groupName(group).toLowerCase().includes(q),
  );
});

const filteredPassports = computed(() => {
  const q = passportSearch.value.toLowerCase().trim();
  return form.Passports.filter(
    (user) =>
      !q || String(user.Name || "").toLowerCase().includes(q) || String(user.Passport).includes(q),
  );
});

const modeLabel = (key) => MODES.find((entry) => entry.key === key)?.label || key;
const typeLabel = (key) => TYPES.find((entry) => entry.key === key)?.label || key;

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    // Clones explícitos: sem eles o formulário mutaria o objeto que está em admin.stores, e
    // cancelar deixaria a lista da esquerda já alterada.
    Items: [...(value?.Items || [])].map((entry) => ({ ...entry })),
    Groups: [...(value?.Groups || [])],
    Passports: [...(value?.Passports || [])].map((user) => ({ ...user })),
    Route: value?.Route ?? "",
    Title: value?.Title ?? "",
    Item: value?.Item ?? "",
    Enabled: value ? value.Enabled !== false : true,
    IgnoreDebt: value ? value.IgnoreDebt === true : false,
  });
  selectedName.value = value?.Name ?? undefined;
  editing.value = true;
  activeTab.value = "config";
  itemSearch.value = "";
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedName.value = undefined;
  editing.value = false;
}

async function addItem(key) {
  if (!key || form.Items.some((entry) => entry.Item === key)) return;

  // No topo, e com foco no preço: adicionar um item cujo preço fica em zero é a forma mais fácil
  // de a loja passar a dar item de graça sem ninguém perceber.
  form.Items.unshift({ Item: key, Price: 0 });

  await nextTick();
  priceRefs.value[key]?.focus?.();
}

function removeItem(index) {
  form.Items.splice(index, 1);
}

function toggleGroup(group) {
  const index = form.Groups.indexOf(group);
  if (index >= 0) form.Groups.splice(index, 1);
  else form.Groups.push(group);
}

function openAddUser() {
  passport.value = "";
  showAddUser.value = true;
}

async function addUser() {
  if (addingUser.value) return;

  const id = Number.parseInt(passport.value);
  if (!id || id < 1) {
    notify({ type: "vermelho", title: "Atenção", text: "Digite um passaporte válido." });
    return;
  }
  if (form.Passports.some((user) => user.Passport === id)) {
    showAddUser.value = false;
    notify({ type: "amarelo", title: "Atenção", text: "Este usuário já foi adicionado." });
    return;
  }

  addingUser.value = true;
  try {
    const user = await fetchNui("PlayerName", { Passport: id });
    if (!user) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: "Nenhum usuário encontrado com esse passaporte.",
      });
      return;
    }
    form.Passports.push(user);
    showAddUser.value = false;
  } finally {
    addingUser.value = false;
  }
}

async function save() {
  if (!String(form.Name).trim()) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um nome para a Loja." });
    return;
  }
  if (form.Type === "Consume" && !form.Item) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione o item usado como moeda." });
    return;
  }
  if (form.Items.length === 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Adicione pelo menos um item à Loja." });
    activeTab.value = "items";
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveStore", JSON.parse(JSON.stringify(form)));
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    upsertStore(response.Store);
    setForm(response.Store);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeStore() {
  if (!form.Id) return;

  deleting.value = true;
  try {
    const response = await fetchNui("DeleteStore", { Name: form.Name });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível excluir a Loja.",
      });
      return;
    }
    removeStoreLocal(form.Name);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Loja excluída." });
  } finally {
    deleting.value = false;
  }
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));
watch(showAddUser, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingStoreForm,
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
        <Empty v-if="filteredStores.length === 0" text="Nenhuma Loja encontrada. Crie uma nova." />
        <div v-else class="space-y-2">
          <button
            v-for="store in filteredStores"
            :key="store.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedName === store.Name
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
              !store.Enabled && selectedName !== store.Name ? 'opacity-40' : '',
            ]"
            :disabled="selectedName === store.Name"
            @click="setForm(store)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-0.5">
              <p class="truncate">{{ store.Title || store.Name }}</p>
              <p class="text-xs opacity-50 truncate">
                {{ store.Name }} · {{ store.Items.length }}
                {{ store.Items.length === 1 ? "item" : "itens" }} ·
                {{ locationCountOf(store.Name) }}
                {{ locationCountOf(store.Name) === 1 ? "ponto" : "pontos" }}
              </p>
            </span>
            <span
              v-if="!store.Enabled"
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
            {{ form.Id ? "LOJA" : "NOVA LOJA" }}
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ form.Id ? form.Title || form.Name : "Criar loja" }}
          </h2>
          <p class="text-white/40 text-sm">
            {{ modeLabel(form.Mode) }} · pagamento em {{ typeLabel(form.Type).toLowerCase() }}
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
        <div v-if="editing" :key="formKey" class="flex-1 flex flex-col gap-4 overflow-hidden">
          <nav class="flex items-center gap-6 border-b border-white/10 shrink-0">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              type="button"
              :class="[
                'relative flex items-center gap-2 pb-3 text-sm font-bold transition-colors',
                activeTab === tab.key ? 'text-white' : 'text-white/40 hover:text-white/70',
              ]"
              @click="activeTab = tab.key"
            >
              <span>{{ tab.label }}</span>
              <span
                v-if="tab.count"
                class="text-[0.65rem] py-0.5 px-1.5 rounded bg-white/10 text-white/60"
              >
                {{ tab.count }}
              </span>
              <span
                v-if="activeTab === tab.key"
                :class="[
                  'absolute -bottom-px left-0 w-full h-0.5 rounded-full',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />
            </button>
          </nav>

          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
            <div v-if="activeTab === 'config'" class="space-y-5">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <Input v-model="form.Name" label="Nome interno" :disabled="!!form.Id" :max="60" />
                  <small class="block text-white/40 text-xs mt-1.5 px-1 leading-relaxed">
                    Não pode mudar depois de criada: é por este nome que as máquinas de café, os
                    balcões de comida e os objetos colocáveis abrem a loja.
                  </small>
                </div>
                <Input
                  v-model="form.Title"
                  label="Título exibido (opcional)"
                  placeholder="Ex.: Loja de Armamentos"
                  :max="100"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="relative">
                  <Dropdown>
                    <template #trigger="{ isOpen }">
                      <Container
                        :class="[
                          'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
                          isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
                        ]"
                      >
                        <label
                          class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none"
                        >
                          Sentido
                        </label>
                        <div class="flex items-center gap-2">
                          <p class="flex-1 truncate">{{ modeLabel(form.Mode) }}</p>
                          <ChevronDown class="text-white/50 size-4 min-w-4" />
                        </div>
                      </Container>
                    </template>
                    <template #content="{ close: closeDropdown }">
                      <div
                        class="bg-from ring-1 p-2 ring-white/5 space-y-0.5 rounded-lg mt-1"
                      >
                        <button
                          v-for="mode in MODES"
                          :key="mode.key"
                          type="button"
                          :class="[
                            'w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm',
                            form.Mode === mode.key
                              ? theme.grayscale
                                ? 'bg-white text-from ring-white'
                                : 'bg-main text-mainText ring-main'
                              : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white',
                          ]"
                          @click="
                            () => {
                              form.Mode = mode.key;
                              closeDropdown();
                            }
                          "
                        >
                          {{ mode.label }}
                        </button>
                      </div>
                    </template>
                  </Dropdown>
                </div>

                <div class="relative">
                  <Dropdown>
                    <template #trigger="{ isOpen }">
                      <Container
                        :class="[
                          'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
                          isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
                        ]"
                      >
                        <label
                          class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none"
                        >
                          Pagamento
                        </label>
                        <div class="flex items-center gap-2">
                          <p class="flex-1 truncate">{{ typeLabel(form.Type) }}</p>
                          <ChevronDown class="text-white/50 size-4 min-w-4" />
                        </div>
                      </Container>
                    </template>
                    <template #content="{ close: closeDropdown }">
                      <div class="bg-from ring-1 p-2 ring-white/5 space-y-0.5 rounded-lg mt-1">
                        <button
                          v-for="type in TYPES"
                          :key="type.key"
                          type="button"
                          :class="[
                            'w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm',
                            form.Type === type.key
                              ? theme.grayscale
                                ? 'bg-white text-from ring-white'
                                : 'bg-main text-mainText ring-main'
                              : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white',
                          ]"
                          @click="
                            () => {
                              form.Type = type.key;
                              closeDropdown();
                            }
                          "
                        >
                          {{ type.label }}
                        </button>
                      </div>
                    </template>
                  </Dropdown>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <ItemSelect
                  v-if="form.Type === 'Consume'"
                  v-model="form.Item"
                  :catalog="itemCatalog"
                  label="Item usado como moeda"
                />
                <div v-else />
                <Input v-model="form.Route" label="Bucket (vazio = todos)" number step="1" />
              </div>

              <div class="grid grid-cols-2 gap-3 pt-1">
                <div class="space-y-1.5">
                  <Checkbox v-model="form.Enabled" label="Loja ativa" />
                  <p class="text-xs text-white/40 pl-8 leading-relaxed">
                    Desligada, ela não abre e os pontos dela somem do mapa — sem perder os preços.
                  </p>
                </div>
                <div class="space-y-1.5">
                  <Checkbox v-model="form.IgnoreDebt" label="Permitir com dívidas" />
                  <p class="text-xs text-white/40 pl-8 leading-relaxed">
                    Abre mesmo com impostos ou multas em aberto. É o que mantém acessível a loja
                    onde a dívida é quitada.
                  </p>
                </div>
              </div>
            </div>

            <div v-else-if="activeTab === 'items'" class="flex flex-col gap-4 size-full">
              <div class="w-full flex items-center gap-2 shrink-0">
                <div class="flex-1">
                  <SearchInput v-model="itemSearch" placeholder="Buscar item da loja..." />
                </div>
                <div class="w-72">
                  <ItemSelect
                    :model-value="''"
                    :catalog="availableCatalog"
                    placeholder="Adicionar item..."
                    compact
                    @update:model-value="addItem"
                  />
                </div>
              </div>

              <div v-if="filteredItems.length" class="flex-1 space-y-2">
                <div
                  v-for="{ item, index } in filteredItems"
                  :key="item.Item"
                  class="flex items-center gap-4 py-2 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <img
                    v-if="getItemImage(item.Item)"
                    :src="getItemImage(item.Item)"
                    class="size-10 min-w-10 object-contain"
                    loading="lazy"
                  />
                  <div v-else class="size-10 min-w-10 rounded bg-white/5" />

                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold truncate">{{ getItemName(item.Item) }}</p>
                    <p class="text-xs text-white/40 truncate">{{ item.Item }}</p>
                  </div>

                  <div class="w-32 shrink-0">
                    <Input
                      :ref="(el) => (priceRefs[item.Item] = el)"
                      v-model="item.Price"
                      compact
                      number
                      step="1"
                      placeholder="Preço"
                    />
                  </div>

                  <ActionButton
                    type="destroy"
                    tooltip="Remover item"
                    @click="removeItem(index)"
                  />
                </div>
              </div>
              <Empty
                v-else
                class="flex-1"
                :text="
                  form.Items.length
                    ? 'Nenhum item encontrado na busca.'
                    : 'Nenhum item nesta loja ainda.'
                "
              />
            </div>

            <div v-else-if="activeTab === 'groups'" class="space-y-5">
              <SearchInput v-model="groupSearch" placeholder="Buscar grupo..." />
              <p class="text-xs text-white/40 leading-relaxed">
                Sem nenhum grupo e nenhum usuário, a loja é pública. O acesso exige o grupo
                <b>em serviço</b>, não só pertencer a ele.
              </p>
              <div class="grid grid-cols-3 gap-2">
                <div
                  v-for="group in filteredGroups"
                  :key="group"
                  :class="[
                    'flex items-center gap-2.5 py-3 px-5 rounded-md ring-1 cursor-pointer transition-colors',
                    form.Groups.includes(group)
                      ? theme.grayscale
                        ? 'ring-white/25 bg-white/10'
                        : 'ring-main/25 bg-main/5'
                      : 'ring-white/5 bg-white/5 hover:bg-white/10',
                  ]"
                  @click="toggleGroup(group)"
                >
                  <span
                    :class="[
                      'size-7 min-w-7 rounded flex items-center justify-center text-xs font-extrabold',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'text-white bg-white/10'
                          : 'text-main bg-main/10'
                        : 'text-white/50 bg-white/5',
                    ]"
                  >
                    {{
                      groupName(group)
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()
                    }}
                  </span>
                  <span class="min-w-0 flex flex-col gap-0.5">
                    <strong class="text-sm truncate block">{{ groupName(group) }}</strong>
                    <small class="text-xs text-white/40 truncate block">{{ group }}</small>
                  </span>
                  <div
                    :class="[
                      'ml-auto size-5 min-w-5 flex items-center justify-center ring-1 rounded-md transition',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'ring-white/10 bg-white/5',
                    ]"
                  >
                    <Check
                      :class="[
                        'size-3.5 transition-opacity',
                        { 'opacity-0': !form.Groups.includes(group) },
                      ]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="flex flex-col gap-5 size-full">
              <div class="w-full flex items-center gap-2">
                <div class="flex-1">
                  <SearchInput
                    v-model="passportSearch"
                    placeholder="Buscar por nome ou passaporte..."
                  />
                </div>
                <ActionButton
                  type="primary"
                  size="md"
                  :icon="Plus"
                  tooltip="Adicionar usuário"
                  @click="openAddUser"
                />
              </div>
              <div
                v-if="filteredPassports.length"
                class="flex-1 grid grid-cols-3 auto-rows-min gap-2"
              >
                <div
                  v-for="user in filteredPassports"
                  :key="user.Passport"
                  class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'size-6 min-w-6 rounded flex items-center justify-center text-xs font-extrabold',
                      theme.grayscale ? 'text-white bg-white/10' : 'text-main bg-main/10',
                    ]"
                  >
                    #
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold truncate">{{ user.Name }}</p>
                    <p class="text-xs text-white/40 truncate">{{ user.Passport }}</p>
                  </div>
                  <ActionButton
                    type="destroy"
                    tooltip="Remover acesso"
                    class="ml-auto"
                    @click="
                      form.Passports = form.Passports.filter(
                        (item) => item.Passport !== user.Passport,
                      )
                    "
                  />
                </div>
              </div>
              <Empty
                v-else
                class="flex-1"
                :text="
                  form.Passports.length
                    ? 'Nenhum usuário encontrado na busca.'
                    : 'O acesso ainda pode ser concedido por grupo.'
                "
              />
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <button
              v-if="form.Id"
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
              @click="showDelete = true"
            >
              <Trash class="size-4 min-w-4" />
              <span>Excluir</span>
            </button>
            <div v-else />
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
          <Empty text="Selecione uma Loja na lista para editar ou crie uma nova.">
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
      title="Excluir loja"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="removeStore"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir <b>{{ form.Title || form.Name }}</b> e os {{ form.Items.length }} preços dela? Se
        algum ped ou objeto colocável abrir esta loja pelo nome <b>{{ form.Name }}</b>, ele deixa
        de funcionar. Para desligar sem perder nada, desmarque "Loja ativa".
      </p>
    </Dialog>

    <Dialog
      :show="showAddUser"
      title="Adicionar usuário"
      :icon="Plus"
      confirm-text="Adicionar"
      :loading="addingUser"
      width="w-[28rem]"
      @close="showAddUser = false"
      @confirm="addUser"
    >
      <Input v-model="passport" label="Passaporte" number step="1" placeholder="Ex.: 42" />
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
