/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 *
 * Ativo apenas em `import.meta.env.DEV && isBrowser()` — em produção vira
 * código morto e some do bundle; dentro do CEF do FiveM não ativa porque
 * `window.invokeNative` existe lá.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://atmusbr.github.io/theme.json";
  const BACKGROUND_URL = "https://atmusbr.github.io/background-blur.jpg";
  const FAVICON_URL = "https://atmusbr.github.io/favicon.png";

  // ─── 1) Stub GetParentResourceName ──────────────────────────────────────────
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "loja";
  }

  // ─── 2) Patch fetch ──────────────────────────────────────────────────────────
  const realFetch = window.fetch.bind(window);
  let themeCache = null;
  let purchaseShouldFail = false;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return themeCache;
  };

  const callbacks = {
    Theme: () => getTheme(),

    Purchase: (body) => {
      if (purchaseShouldFail) {
        console.log("[mock] Purchase FALHOU (forçado)", body);
        purchaseShouldFail = false; // reseta após usar
        return false;
      }
      console.log("[mock] Purchase OK", body);
      return true;
    },

    Close: (body) => {
      console.log("[mock] Close", body);
      return "Ok";
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:loja|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* noop */
    }

    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // ─── 3) Favicon + fundo ─────────────────────────────────────────────────────
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;
    Object.assign(document.body.style, {
      backgroundImage: `url("${BACKGROUND_URL}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    });
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // ─── 4) Helpers ──────────────────────────────────────────────────────────────
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  const randomPrice = () => Math.round((Math.random() * 950 + 50) / 50) * 50;
  const randomAmount = () => Math.floor(Math.random() * 9) + 1;

  const buildItems = async (mode, count = 100) => {
    const theme = await getTheme();
    const keys = Object.keys(theme.items || {});
    const shuffled = keys.sort(() => Math.random() - 0.5).slice(0, count);
    const Items = {};
    shuffled.forEach((key) => {
      Items[key] =
        mode === "Sell"
          ? { Price: randomPrice(), Amount: randomAmount() }
          : randomPrice();
    });
    return Items;
  };

  window.nui = {
    send,

    // Abre em modo Compra — itens aleatórios do theme.json
    buy: async (count) => {
      const Items = await buildItems("Buy", count);
      send("Open", {
        Mode: "Buy",
        CanToggle: true,
        Left: "Loja de Conveniência",
        Right: "Carrinho",
        Items,
      });
    },

    // Abre em modo Venda — itens aleatórios com Amount
    sell: async (count) => {
      const Items = await buildItems("Sell", count);
      send("Open", {
        Mode: "Sell",
        CanToggle: true,
        Left: "Venda de Itens",
        Right: "Cesta",
        Items,
      });
    },

    // Abre com payload customizado (ou Buy padrão)
    open: async (payload) => {
      if (payload) {
        send("Open", payload);
        return;
      }
      await window.nui.buy();
    },

    // Fecha
    close: () => send("Close"),

    // Toasts — type: "verde" | "vermelho" | "amarelo" | "azul"
    notify: (type = "verde", title = "Teste", text = "Mensagem de teste") =>
      send("Notify", { Type: type, Title: title, Message: text }),

    // Faz a PRÓXIMA Purchase retornar false (testa toast de erro)
    failNextPurchase: () => {
      purchaseShouldFail = true;
      console.log("[mock] próxima Purchase vai falhar");
    },
  };

  // ─── 5) Seed inicial ─────────────────────────────────────────────────────────
  setTimeout(async () => {
    await window.nui.buy();

    console.log(
      [
        "%c[mock] Helpers disponíveis em window.nui:",
        "",
        "  nui.buy()                                   // Compra — todos os itens do theme",
        "  nui.buy(10)                                 // Compra — 10 itens aleatórios",
        "  nui.sell()                                  // Venda — itens com Amount aleatório",
        "  nui.sell(5)                                 // Venda — 5 itens",
        "  nui.open({ Mode, Left, Right, Items })      // payload totalmente customizado",
        "  nui.close()                                 // fecha a loja",
        "",
        "  nui.notify('verde',    'Ok',   'Mensagem') // toast verde",
        "  nui.notify('vermelho', 'Erro', 'Mensagem') // toast vermelho",
        "  nui.notify('amarelo',  'Aviso','Mensagem') // toast amarelo",
        "  nui.notify('azul',     'Info', 'Mensagem') // toast azul",
        "",
        "  nui.failNextPurchase()                     // próxima compra/venda falha",
        "  nui.send('Ação', payload)                  // evento NUI raw",
      ].join("\n"),
      "font-weight:bold;color:#7c83f7",
    );
  }, 50);
}
