import { ref } from "vue";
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
