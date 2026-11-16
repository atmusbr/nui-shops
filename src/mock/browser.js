/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 *
 * Ativo apenas em `import.meta.env.DEV && isBrowser()` — em produção vira código morto e some do
 * bundle; dentro do CEF do FiveM não ativa porque `window.invokeNative` existe lá.
 *
 * As mensagens de erro dos handlers administrativos são iguais, palavra por palavra, às de
 * server/admin.lua. Divergir aqui faz o mock validar um fluxo que o servidor recusa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  // ─── 1) Stub GetParentResourceName ──────────────────────────────────────────
  // "shops", o nome real da pasta. Era "loja", que casava com o regex daqui e por isso parecia
  // funcionar — mas o registerTheme procura override de cor em `response.scripts[resourceName]`,
  // então a chave consultada era a errada.
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "shops";
  }

  // ─── 2) Estado em memória (espelha o banco) ─────────────────────────────────
  let stores = [
    {
      Id: 1,
      Name: "Ammunation",
      Title: "Loja de Armamentos",
      Mode: "Buy",
      Type: "Cash",
      Item: null,
      Route: null,
      Items: [
        { Item: "WEAPON_BAT", Price: 975 },
        { Item: "WEAPON_CROWBAR", Price: 975 },
        { Item: "WEAPON_HAMMER", Price: 975 },
        { Item: "WEAPON_MACHETE", Price: 975 },
      ],
      Groups: [],
      Passports: [],
      IgnoreDebt: false,
      Enabled: true,
    },
    {
      // Restrita por grupo: exercita a aba Grupos e o rótulo "em serviço".
      Id: 2,
      Name: "Police",
      Title: "",
      Mode: "Buy",
      Type: "Cash",
      Item: null,
      Route: null,
      Items: [
        { Item: "vest", Price: 100 },
        { Item: "handcuff", Price: 50 },
        { Item: "lockpick", Price: 100 },
      ],
      Groups: ["Policia"],
      Passports: [{ Passport: 42, Name: "Fulano de Tal" }],
      IgnoreDebt: false,
      Enabled: true,
    },
    {
      // Venda pagando em item: o único caminho que mostra o ItemSelect de moeda.
      Id: 3,
      Name: "Clandestine",
      Title: "Receptador",
      Mode: "Sell",
      Type: "Consume",
      Item: "dirtydollar",
      Route: null,
      Items: [
        { Item: "rammemory", Price: 375 },
        { Item: "processor", Price: 725 },
        { Item: "videocard", Price: 4225 },
      ],
      Groups: [],
      Passports: [],
      IgnoreDebt: false,
      Enabled: true,
    },
    {
      // Bucket próprio + IgnoreDebt: é a loja onde a dívida é quitada.
      Id: 4,
      Name: "Banned",
      Title: "",
      Mode: "Buy",
      Type: "Gemstone",
      Item: null,
      Route: 9999998,
      Items: [{ Item: "banned_reduce", Price: 10 }],
      Groups: [],
      Passports: [],
      IgnoreDebt: true,
      Enabled: true,
    },
    {
      // Loja de ped: existe sem nenhum ponto no mapa, aberta por nome pelo resource `atmus`.
      Id: 5,
      Name: "Coffee",
      Title: "Máquina de Café",
      Mode: "Buy",
      Type: "Cash",
      Item: null,
      Route: null,
      Items: [{ Item: "coffeecup", Price: 150 }],
      Groups: [],
      Passports: [],
      IgnoreDebt: false,
      Enabled: true,
    },
    {
      // Desativada: exercita o badge OFF e o sumiço dos pontos.
      Id: 6,
      Name: "Megamall",
      Title: "Megamall",
      Mode: "Buy",
      Type: "Cash",
      Item: null,
      Route: null,
      Items: [
        { Item: "rope", Price: 925 },
        { Item: "scuba", Price: 975 },
      ],
      Groups: [],
      Passports: [],
      IgnoreDebt: false,
      Enabled: false,
    },
  ];

  let locations = [
    {
      Id: 1,
      StoreName: "Ammunation",
      Name: "Loja de Armamentos",
      Coords: { x: 1692.27, y: 3760.91, z: 34.69 },
      Route: null,
      Sound: false,
      ShowDistance: 5.0,
      ExpandDistance: 2.0,
      Enabled: true,
    },
    {
      Id: 2,
      StoreName: "Ammunation",
      Name: "Loja de Armamentos",
      Coords: { x: 253.8, y: -50.47, z: 69.94 },
      Route: null,
      Sound: false,
      ShowDistance: 5.0,
      ExpandDistance: 2.0,
      Enabled: true,
    },
    {
      Id: 3,
      StoreName: "Police",
      Name: null,
      Coords: { x: -989.07, y: -1998.44, z: 13.31 },
      Route: null,
      Sound: false,
      ShowDistance: 5.0,
      ExpandDistance: 2.0,
      Enabled: true,
    },
    {
      Id: 4,
      StoreName: "Banned",
      Name: null,
      Coords: { x: 1765.67, y: 2566.08, z: 45.56 },
      Route: 9999998,
      Sound: false,
      ShowDistance: 5.0,
      ExpandDistance: 2.0,
      Enabled: true,
    },
    {
      Id: 5,
      StoreName: "Megamall",
      Name: "Megamall",
      Coords: { x: 46.7, y: -1749.71, z: 29.62 },
      Route: null,
      Sound: true,
      ShowDistance: 5.0,
      ExpandDistance: 2.0,
      Enabled: true,
    },
  ];

  let settings = { BlockWanted: true, BlockDebt: true };

  const knownUsers = {
    42: "Fulano de Tal",
    77: "Ciclana Souza",
    1: "Beltrano Lima",
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const nextId = (list) => Math.max(0, ...list.map((entry) => entry.Id)) + 1;

  // ─── 3) Patch fetch ─────────────────────────────────────────────────────────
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
    // O theme.json do CDN não traz `groups`; sem eles a aba Grupos abre vazia e não dá para
    // testar a permissão por grupo.
    if (!themeCache.groups) {
      themeCache.groups = {
        Policia: { Name: "Polícia" },
        Hospital: { Name: "Hospital" },
        Bennys: { Name: "Bennys" },
        Admin: { Name: "Administração" },
        Mecanico: { Name: "Mecânico" },
      };
    }
    return themeCache;
  };

  const adminPayload = (Form) => ({
    Stores: clone(stores),
    Locations: clone(locations),
    Settings: clone(settings),
    Form: Form ? clone(Form) : null,
  });

  const callbacks = {
    Theme: () => getTheme(),

    Purchase: (body) => {
      if (purchaseShouldFail) {
        console.log("[mock] Purchase FALHOU (forçado)", body);
        purchaseShouldFail = false;
        return false;
      }
      console.log("[mock] Purchase OK", body);
      return true;
    },

    Close: (body) => {
      console.log("[mock] Close", body);
      return "Ok";
    },

    AdminClose: () => true,

    PlayerName: (body) => {
      const id = Number(body?.Passport);
      const name = knownUsers[id];
      return name ? { Passport: id, Name: name } : false;
    },

    SaveStore: (body) => {
      const name = String(body?.Name || "").trim();
      if (!name) return notifyResult(false, "Informe um nome para a Loja.");

      const current = stores.find((entry) => entry.Name === name);
      if (body?.Id && !current) return notifyResult(false, "Loja não encontrada.");

      if (body.Mode !== "Buy" && body.Mode !== "Sell") {
        return notifyResult(false, "Selecione se a Loja compra ou vende.");
      }
      if (!["Cash", "Consume", "Gemstone"].includes(body.Type)) {
        return notifyResult(false, "Selecione uma forma de pagamento válida.");
      }
      if (body.Type === "Consume" && !body.Item) {
        return notifyResult(false, "Selecione o item usado como moeda.");
      }
      if (body.Mode === "Sell" && body.Type === "Gemstone") {
        return notifyResult(false, "Venda por diamantes não é suportada.");
      }

      const items = (body.Items || [])
        .filter((entry) => entry.Item && Number(entry.Price) >= 0)
        .map((entry) => ({ Item: entry.Item, Price: Math.floor(Number(entry.Price)) }))
        .sort((a, b) => a.Item.localeCompare(b.Item));

      if (items.length === 0) {
        return notifyResult(false, "Adicione pelo menos um item à Loja.");
      }

      const store = {
        Id: current?.Id ?? nextId(stores),
        Name: name,
        Title: body.Title || "",
        Mode: body.Mode,
        Type: body.Type,
        Item: body.Type === "Consume" ? body.Item : null,
        Route: body.Route === "" || body.Route == null ? null : Number(body.Route),
        Items: items,
        Groups: [...(body.Groups || [])],
        Passports: [...(body.Passports || [])],
        IgnoreDebt: !!body.IgnoreDebt,
        Enabled: body.Enabled !== false,
      };

      if (current) stores.splice(stores.indexOf(current), 1, store);
      else stores.push(store);

      setTimeout(() => send("StoreUpdated", clone(store)), 10);

      return notifyResult(true, current ? "Loja atualizada." : "Loja criada.", clone(store));
    },

    DeleteStore: (body) => {
      const store = stores.find((entry) => entry.Name === body?.Name);
      if (!store) return notifyResult(false, "Loja não encontrada.");

      if (locations.some((entry) => entry.StoreName === store.Name)) {
        return notifyResult(false, "Existem pontos usando essa Loja. Reatribua-os antes de excluir.");
      }

      stores = stores.filter((entry) => entry.Name !== store.Name);
      setTimeout(() => send("StoreRemoved", store.Name), 10);
      return true;
    },

    SaveLocation: (body) => {
      if (!body?.Coords?.x && body?.Coords?.x !== 0) {
        return notifyResult(false, "Selecione a localização do ponto no mapa.");
      }
      if (!body?.StoreName || !stores.some((entry) => entry.Name === body.StoreName)) {
        return notifyResult(false, "Selecione uma Loja válida.");
      }

      const current = locations.find((entry) => entry.Id === Number(body.Id));
      const location = {
        Id: current?.Id ?? nextId(locations),
        StoreName: body.StoreName,
        Name: body.Name || null,
        Coords: {
          x: Number(body.Coords.x),
          y: Number(body.Coords.y),
          z: Number(body.Coords.z),
        },
        Route: body.Route === "" || body.Route == null ? null : Number(body.Route),
        Sound: !!body.Sound,
        ShowDistance: Number(body.ShowDistance) || 5.0,
        ExpandDistance: Number(body.ExpandDistance) || 2.0,
        Enabled: body.Enabled !== false,
      };

      if (current) locations.splice(locations.indexOf(current), 1, location);
      else locations.push(location);

      setTimeout(() => send("LocationUpdated", clone(location)), 10);

      return notifyResult(true, current ? "Ponto atualizado." : "Ponto criado.", clone(location));
    },

    DeleteLocation: (body) => {
      const id = Number(body?.Id);
      if (!locations.some((entry) => entry.Id === id)) return false;

      locations = locations.filter((entry) => entry.Id !== id);
      setTimeout(() => send("LocationRemoved", id), 10);
      return true;
    },

    SaveSettings: (body) => {
      settings = { BlockWanted: !!body?.BlockWanted, BlockDebt: !!body?.BlockDebt };
      return notifyResult(true, "Configurações salvas.", clone(settings));
    },

    GoToLocation: (body) => {
      console.log("[mock] GoToLocation", body);
      return true;
    },

    // Simula o round-trip de fechar a NUI, mirar no mundo e reabrir com o rascunho — com um
    // deslocamento nas coordenadas para dar para ver que mudou.
    SelectLocationPoint: (body) => {
      const form = clone(body || {});
      const base = form.Coords || { x: 0, y: 0, z: 30 };
      form.Coords = {
        x: Number((base.x + (Math.random() * 20 - 10)).toFixed(2)),
        y: Number((base.y + (Math.random() * 20 - 10)).toFixed(2)),
        z: Number(Number(base.z).toFixed(2)),
      };

      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 300);
      return true;
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:shops|vrp|nui-fallback)\/(.+)$/.exec(url);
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
    console.log(`[mock] ${method}`, body, data);
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // ─── 4) Favicon + fundo ─────────────────────────────────────────────────────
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

  // ─── 5) Helpers ─────────────────────────────────────────────────────────────
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");

  const randomPrice = () => Math.round((Math.random() * 950 + 50) / 50) * 50;
  const randomAmount = () => Math.floor(Math.random() * 9) + 1;

  const buildItems = async (mode, count = 100) => {
    const theme = await getTheme();
    const keys = Object.keys(theme.items || {});
    const shuffled = keys.sort(() => Math.random() - 0.5).slice(0, count);
    const Items = {};
    shuffled.forEach((key) => {
      Items[key] =
        mode === "Sell" ? { Price: randomPrice(), Amount: randomAmount() } : randomPrice();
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
        Left: "Loja de Conveniência",
        Right: "Meu Carrinho",
        Items,
      });
    },

    // Abre em modo Venda — itens aleatórios com Amount
    sell: async (count) => {
      const Items = await buildItems("Sell", count);
      send("Open", {
        Mode: "Sell",
        Left: "Venda de Itens",
        Right: "Cesta de Itens",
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

    close: () => send("Close"),

    // Painel administrativo
    openAdmin: async () => {
      await getTheme();
      send("AdminOpen", adminPayload(null));
    },
    closeAdmin: () => send("AdminClose"),

    // Broadcast vindo de outro admin — testa a sincronização sem salvar nada aqui
    broadcastStore: (name) => {
      const store = stores.find((entry) => entry.Name === name);
      if (store) send("StoreUpdated", clone(store));
    },
    broadcastLocation: (id) => {
      const location = locations.find((entry) => entry.Id === Number(id));
      if (location) send("LocationUpdated", clone(location));
    },
    removeLocationBroadcast: (id) => send("LocationRemoved", Number(id)),

    // Toasts — type: "verde" | "vermelho" | "amarelo" | "azul"
    notify: (type = "verde", title = "Teste", text = "Mensagem de teste") =>
      send("Notify", { Type: type, Title: title, Message: text }),

    // Faz a PRÓXIMA Purchase retornar false (testa toast de erro)
    failNextPurchase: () => {
      purchaseShouldFail = true;
      console.log("[mock] próxima Purchase vai falhar");
    },
  };

  // ─── 6) Seed inicial ────────────────────────────────────────────────────────
  setTimeout(async () => {
    await window.nui.buy();

    console.log(
      [
        "%c[mock] Helpers disponíveis em window.nui:",
        "",
        "  nui.buy()                                   // Compra — todos os itens do theme",
        "  nui.buy(10)                                 // Compra — 10 itens aleatórios",
        "  nui.sell()                                  // Venda — itens com Amount aleatório",
        "  nui.open({ Mode, Left, Right, Items })      // payload totalmente customizado",
        "  nui.close()                                 // fecha a loja",
        "",
        "  nui.openAdmin()                             // abre o painel administrativo",
        "  nui.closeAdmin()                            // fecha o painel",
        "  nui.broadcastStore('Ammunation')            // simula outro admin salvando a loja",
        "  nui.broadcastLocation(1)                    // simula outro admin salvando o ponto",
        "  nui.removeLocationBroadcast(1)              // simula outro admin excluindo o ponto",
        "",
        "  nui.notify('verde',    'Ok',   'Mensagem') // toast verde",
        "  nui.notify('vermelho', 'Erro', 'Mensagem') // toast vermelho",
        "  nui.notify('amarelo',  'Aviso','Mensagem') // toast amarelo",
        "",
        "  nui.failNextPurchase()                     // próxima compra/venda falha",
        "  nui.send('Ação', payload)                  // evento NUI raw",
      ].join("\n"),
      "font-weight:bold;color:#7c83f7",
    );
  }, 50);
}
