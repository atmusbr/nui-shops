import { computed, ref } from "vue";
import itemImage from "@utils/itemImage";

export const theme = ref({ grayscale: false });

const getBase = (key) => String(key || "").split("-")[0];

const formatKey = (key) =>
  String(key || "")
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

export const getItemDef = (key) =>
  (theme.value.items || {})[getBase(key)] || null;

export const getItemName = (key) => getItemDef(key)?.Name || formatKey(key);

export const getItemImage = (key) => {
  const def = getItemDef(key);
  return def?.Index != null ? itemImage(def.Index) : null;
};

/**
 * Catálogo `[{Item, Name}]` para o ItemSelect — derivado direto de theme.value.items, que já vem
 * de graça no callback Theme do vrp. Não existe callback dedicado para listar itens.
 */
export const itemCatalog = computed(() =>
  Object.entries(theme.value.items || {}).map(([Item, Data]) => ({
    Item,
    Name: Data?.Name || Item,
  })),
);

/** Nome legível de um grupo do vRP; cai na chave quando o tema não trouxe o grupo. */
export const groupName = (group) => theme.value.groups?.[group]?.Name || group;
