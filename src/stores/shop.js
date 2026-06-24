import { defineStore } from "pinia";
import { ref, computed } from "vue";
import fetchNui from "@utils/fetchNui";
import { getItemDef } from "@stores/theme";

export const useShopStore = defineStore("shop", () => {
  const mode = ref("Buy"); // "Buy" | "Sell"
  const canToggle = ref(false);
  const left = ref("");
  const right = ref("");
  const items = ref([]); // { id, price, amount }
  const cart = ref([]); // [{ id, qty }]
  const quantities = ref({}); // id -> qty selected in card
  const cartUpdate = ref({ id: null, n: 0 });

  const favorites = ref(
    new Set(JSON.parse(localStorage.getItem("shop:favorites") ?? "[]")),
  );

  function toggleFavorite(id) {
    if (favorites.value.has(id)) favorites.value.delete(id);
    else favorites.value.add(id);
    localStorage.setItem(
      "shop:favorites",
      JSON.stringify([...favorites.value]),
    );
  }

  function isFavorite(id) {
    return favorites.value.has(id);
  }

  const cartTotal = computed(() =>
    cart.value.reduce((sum, e) => {
      const item = items.value.find((i) => i.id === e.id);
      return sum + (item?.price ?? 0) * e.qty;
    }, 0),
  );

  const cartTotalWeight = computed(() => {
    let total = 0;
    for (const e of cart.value) {
      const w = getItemDef(e.id)?.Weight;
      if (w != null) total += w * e.qty;
    }
    return total;
  });

  function open(payload) {
    mode.value = payload.Mode ?? "Buy";
    canToggle.value = payload.CanToggle ?? false;
    left.value = payload.Left ?? "";
    right.value = payload.Right ?? "";

    const rawItems = payload.Items ?? {};
    items.value = Object.entries(rawItems).map(([id, val]) => ({
      id,
      price: typeof val === "number" ? val : val.Price,
      amount: typeof val === "number" ? null : (val.Amount ?? null),
    }));

    cart.value = [];
    quantities.value = {};
    items.value.forEach((item) => {
      quantities.value[item.id] = 1;
    });
  }

  function addToCartWithQty(itemId, qty) {
    const item = items.value.find((i) => i.id === itemId);
    const existing = cart.value.find((e) => e.id === itemId);
    if (existing) {
      const newQty = existing.qty + qty;
      existing.qty =
        item?.amount != null ? Math.min(newQty, item.amount) : newQty;
    } else {
      cart.value.push({ id: itemId, qty });
    }
    cartUpdate.value = { id: itemId, n: cartUpdate.value.n + 1 };
  }

  function addToCart(itemId) {
    const qty = quantities.value[itemId] ?? 1;
    const item = items.value.find((i) => i.id === itemId);
    const existing = cart.value.find((e) => e.id === itemId);

    if (existing) {
      const newQty = existing.qty + qty;
      existing.qty =
        item?.amount != null ? Math.min(newQty, item.amount) : newQty;
    } else {
      cart.value.push({ id: itemId, qty });
    }

    cartUpdate.value = { id: itemId, n: cartUpdate.value.n + 1 };
  }

  function removeFromCart(itemId) {
    cart.value = cart.value.filter((e) => e.id !== itemId);
  }

  function clearCart() {
    cart.value = [];
  }

  function setMode(m) {
    if (mode.value === m) return;
    mode.value = m;
    cart.value = [];
    quantities.value = {};
    items.value.forEach((item) => {
      quantities.value[item.id] = 1;
    });
  }

  function setQty(itemId, raw) {
    const item = items.value.find((i) => i.id === itemId);
    const max = item?.amount ?? Infinity;
    const val = parseInt(raw, 10);
    quantities.value[itemId] = isNaN(val) || val < 1 ? 1 : Math.min(val, max);
  }

  function incrementQty(itemId) {
    const item = items.value.find((i) => i.id === itemId);
    const max = item?.amount ?? Infinity;
    const current = quantities.value[itemId] ?? 1;
    if (current < max) quantities.value[itemId] = current + 1;
  }

  function decrementQty(itemId) {
    if ((quantities.value[itemId] ?? 1) > 1) quantities.value[itemId]--;
  }

  async function purchase() {
    const itemsMap = {};
    cart.value.forEach((e) => {
      itemsMap[e.id] = e.qty;
    });
    return await fetchNui("Purchase", { Items: itemsMap });
  }

  return {
    mode,
    canToggle,
    left,
    right,
    items,
    cart,
    quantities,
    cartTotal,
    cartTotalWeight,
    cartUpdate,
    favorites,
    open,
    addToCart,
    addToCartWithQty,
    removeFromCart,
    clearCart,
    setMode,
    setQty,
    incrementQty,
    decrementQty,
    purchase,
    toggleFavorite,
    isFavorite,
  };
});
