import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "@router";
import "./style.css";
import isBrowser from "@utils/isBrowser";

import vTooltip from "@directives/tooltip";

async function bootstrap() {
  if (import.meta.env.DEV && isBrowser()) {
    await import("./mock/browser");
  }
  createApp(App)
    .use(createPinia())
    .use(router)
    .directive("tooltip", vTooltip)
    .mount("#app");
}

bootstrap();
