/**
 * Registro global dos elementos que o onClickOutside dos Dialog.vue deve
 * ignorar. Dropdown.vue é Teleportado pro <body> (fora da árvore DOM do
 * Dialog), e como o conteúdo passado via <slot/> mantém o contexto de
 * provide/inject de quem o DECLAROU no template — não de quem o renderiza —
 * um provide() dentro do próprio Dialog nunca é visto pelo inject() de um
 * Dropdown usado como seu slot content. Por isso isso vira um singleton de
 * módulo (mesmo espírito de stores/theme.js e stores/notifications.js) em
 * vez de provide/inject.
 */
export const dialogIgnore = [];
