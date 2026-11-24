# Плейбук: минорное обновление Nuxt 4.x в проекте

Инструкция для агентов. Написана по опыту апгрейда `nuxt 4.6.4 → 4.7.0` (ноябрь 2026), но
шаги и ловушки повторяются в каждом миноре 4.x. Ссылаться можно на этот файл целиком.

## Когда применять

- В проекте Nuxt 4.x, вышла новая минорная версия (4.8, 4.9 …) или патч с security-фиксами.
- Задача класс **M** (зависимость + конфиг), **L**, если в проекте есть серверный слой с
  route rules, кешами и своими Nitro-хуками.

## Правила, которые нельзя нарушать

1. **Не минорить «на глаз»** — сначала прочитать release notes (шаг 1).
2. **Не включать эксперименты по ходу апгрейда** (`nitro` в зависимостях = Nitro v3, новые
   `experimental.*`). Апгрейд и внедрение фич — разные задачи и разные коммиты.
3. **`build` и `dev` не запускать одновременно** — дерутся за `.nuxt`. Живой dev-сервер
   пользователя останавливать только с его согласия.
4. **Диф минимальный**: в коммит идут только `package.json`, лок-файл, затронутый конфиг и
   правки кода/тестов, которые потребовала новая версия. Побочный дрейф зависимостей —
   отметить в теле коммита.
5. **Коммит — только после явной просьбы человека.** Отчёт обязан называть хеш и заголовок
   коммита (или прямо сказать, что коммита нет).

## Шаг 0. Снять базу

```bash
git status --short          # дерево должно быть чистым
pnpm why nuxt               # фактическая версия, не диапазон в package.json
pnpm store path             # где стор (в DSH обычно .pnpm-store рядом с проектом)
```

Зафиксировать в отчёте: текущие `nuxt`, `vue`, `nitro`/`nitropack`, версию пакетного менеджера.

## Шаг 1. Прочитать, что меняется

Через Nuxt MCP (`mcp__nuxt__*`):

```
mcp__nuxt__get-changelog        repo: nuxt/nuxt, limit: 10     # последние релизы + fixes
mcp__nuxt__list-blog-posts                                     # найти пост /blog/v4-X
mcp__nuxt__get-blog-post        path: /blog/v4-7               # релизный пост с Heads-Up
mcp__nuxt__get-documentation-page path: /docs/4.x/getting-started/upgrade
```

Если MCP недоступен — `web_fetch` на `https://api.github.com/repos/nuxt/nuxt/releases/tags/vX.Y.Z`
(HTML-страница релиза отдаётся обрезанной, API — полной, в поле `body`).

Выписать в отчёт: security-фиксы, behaviour changes, heads-up, минимальные версии зависимостей.

## Шаг 2. Аудит рисков проекта (grep, не догадки)

| Что проверить                                                       | Зачем                                                                            | Команда                                                     |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `routeRules`                                                        | меняется синтаксис паттернов при Nitro v3; security-адвизори про `_payload.json` | `grep -rn "routeRules" --include=*.ts --include=*.vue`      |
| catch-all страницы (`[...slug].vue`)                                | адвизори про encoded slashes                                                     | `glob "**/[...*].vue"`                                      |
| `from 'h3'` в `server/`                                             | `nuxt/server` vs h3 v1/v2; ломается при Nitro v3                                 | `grep -rn "from 'h3'" server app shared`                    |
| `defineCachedEventHandler`, `cache`/`swr`/`isr`                     | меняется поведение кеша и `cache-control`                                        | `grep -rn "defineCached\|cachedEventHandler"`               |
| блок `devtools` в конфиге                                           | с 4.7 пакет не ставится автоматически                                            | `grep -n "devtools" nuxt.config.ts package.json`            |
| `mockNuxtImport('useRoute'` в тестах                                | усечённый роут ломает inline `<NuxtLink>` (см. ловушку 4.7)                      | `grep -rn "mockNuxtImport('useRoute'" tests`                |
| `experimental.appManifest`, другие workaround'ы                     | после апгрейда часть обходных путей надо снять                                   | `grep -n "experimental\|workaround\|обход" nuxt.config.ts`  |
| `globalThis.$fetch`, `<NuxtClientFallback>`, `@nuxt/rspack-builder` | деприкейшены в 4.7                                                               | `grep -rn "globalThis.\$fetch\|NuxtClientFallback\|rspack"` |

Итог шага — список «что нас реально касается», а не пересказ релиз-нотов.

## Шаг 3. Установка

```bash
pnpm add nuxt@^4.7.0 vue@^3.5.46      # vue — минимум, требуемый релизом (см. Heads-Up)
pnpm install                            # при необходимости — выровнять граф
```

Альтернатива `pnpm nuxt upgrade --dedupe` (официальная рекомендация) хороша в интерактиве, но
для агента хуже: может спросить подтверждение и сама дёргает соседние пакеты. Выбирать
`pnpm add` с явными версиями — диф предсказуем.

**Проверить диф лок-файла**, а не только `package.json`: `pnpm add` перерезолвит соседние
пакеты в пределах их caret-диапазонов (в нашем случае `@nuxt/eslint` 1.15.2 → 1.17.0).
Такой дрейф допустим, если ворота зелёные, но он должен быть назван в теле коммита.

## Шаг 4. Снять устаревшие обходные пути

Искать комментарии вида «убрать, когда выйдет патч» и проверять, есть ли фикс в релиз-нотах:

```bash
grep -n "workaround\|обход\|убрать, когда" nuxt.config.ts
```

Каждый снятый workaround — отдельная строка в отчёте с доказательством (номер коммита фикса
из релиз-нотов). Каждый **оставленный** — с причиной.

## Шаг 5. Ворота (по классу)

```bash
pnpm verify     # lint:all + rules:check + typecheck
pnpm test       # unit + component
pnpm build      # с env источника данных или с моками, если проект это допускает
```

Плюс **проверка старта dev** — обязательна, если снимали workaround в `devServer`/CLI:
запустить `pnpm dev` в фоне, дождаться `Ready in …` и первого рендера, затем погасить дерево
процессов (`taskkill /PID <pid> /T /F`). Остановленное дерево даёт `exit 1` — это норма.

## Шаг 6. Коммит

Conventional Commits, полностью по-английски, тело — что и почему:

```
chore(deps): upgrade nuxt to 4.7.0

Bump nuxt 4.6.4 -> 4.7.0 and vue 3.5.44 -> 3.5.46, which 4.7 requires.
Drop the devServer.host workaround: ... fixed in 4.7 (60b903b95).
```

В коммит не подмешивать посторонние правки; артефакты (`.nuxt`, `.output`, логи) — в ignore.

## Ловушки 4.6 → 4.7 (проверено на живом проекте)

### 1. `vue` ниже `^3.5.46` → предупреждение `NUXT_B7042`

4.7 требует `vue` `^3.5.46`; с 3.5.44 собирается, но Nuxt ругается. Поднимать вместе с nuxt.

### 2. `@nuxt/devtools` больше не зависит от Nuxt

В 4.7 `nuxt` ставит только `@nuxt/devtools-onboard`. Блок `devtools` в конфиге остаётся, но
**без пакета не действует**, а `nuxt dev` предлагает установку интерактивно.

- Ставить: `pnpm add -D @nuxt/devtools` (v4 требует Nuxt ≥ 4.5, у нас 4.7 — подходит).
- **Если v4 не резолвится** (см. ловушку 9) — взять `@nuxt/devtools@^3.4.4`: onboard 4.7
  грузит и v3, и v4; v3 работает с Vite 8. Проверка — в выводе `pnpm dev` появляется
  `DevTools: press Shift + Alt + D in the browser (v3.4.4)`.

### 3. Статичные `<NuxtLink>` в client-бандле резолвятся через `route.matched`

С 4.7 статичная внутренняя ссылка рендерится обычным `<a>` и проверяет активность через
`mayMatchCurrentRoute(currentRoute, path)`. Если роут усечён, падает `TypeError: matched is
not iterable`.

Признак: падают только тесты, монтирующие компонент с `<NuxtLink>` вне страницы
(`mountSuspended`), обычно 2–3 теста; апгрейд `@nuxt/test-utils` не помогает.

Причина: мок `useRoute` возвращает голый объект. Лечение — сохранить форму настоящего роута:

```ts
// было: mockNuxtImport('useRoute', () => () => ({ query: routeQuery.value }))
mockNuxtImport('useRoute', (original) => () => ({ ...original(), query: routeQuery.value }))
```

### 4. Template diagnostics включены по умолчанию

Новые предупреждения `NUXT_B4025`: `<NuxtLink>` со статичным `to`, которому нет страницы.
Ложные срабатывания — ссылка на серверную ручку, файл в `public/` или чужой сайт: добавить
`external`. Отключение (не рекомендуется): `experimental.templateDiagnostics: false`.
Дополнительно в 4.7 есть `build`/`dev` для `typescript.typeCheck` — `'build'` остаётся
разумным дефолтом, `'dev'` замедляет dev.

### 5. Nitro v3 включается сам собой, если в `package.json` появился `nitro`

Nuxt выбирает сервер по наличию пакета: `nitro` → Nitro v3, `nitropack` → Nitro v2. Поэтому:

- не добавлять `nitro` «для devtools/пиров» — сборка молча переедет на Nitro v3;
- при установке пакетов с пиром `nitro: '*'` проверять `git diff package.json` на появление
  `nitro`;
- если Nitro v3 всё же пробуем — только веткой, с `nitroLegacy` по умолчанию и отдельной
  проверкой route rules: `/blog/*` теперь матчит и `/blog/2026/hello`, ломается на ключах с
  двумя `*` (`NUXT_B4029`), а `defineHandler` берётся из `nuxt/server`.

### 6. `devServer.host` (баг 4.6.4) исправлен в 4.7

Симптом: `options.hostname.toLowerCase is not a function` на следующем `nuxt dev`, в
`node_modules/.cache/nuxt/dev-server.json` лежит `{ "$resolve": … }` вместо строки.
Лечение в 4.7: снять обходной `devServer: { host: 'localhost' }` (фикс `60b903b95`).
Снятие обязательно проверить стартом dev (шаг 5).

### 7. Nuxt CLI 4.1 меняет вид вывода `build`/`generate`

Это не ошибка: `• Bundling client`, `* Build complete in …`, список пререндеренных роутов и
подсказка деплоя. Ошибка пререндера теперь перечисляется вместе со ссылающимися страницами
(`nitropack 2.14`).

### 8. Деприкейшены

`<NuxtClientFallback>` → `<NuxtErrorBoundary retry-on-client>`;
`@nuxt/rspack-builder` → `@nuxt/rsbuild-builder`;
`globalThis.$fetch` на клиенте ставится, только если Nuxt видит его использование
(`experimental.globalFetch: true` для невидимых случаев).

### 9. pnpm может зависнуть на резолве (окружение, не проект)

Симптом: `pnpm add <pkg>` висит без вывода бесконечно, счётчик `Progress: resolved` замирает
на одном числе, CPU процесса 0, открыт TLS-сокет к registry. В нашем случае — на
`@nuxt/devtools@4.2.0` (граф тянет `vite-plugin-vue-devtools@^9.0.0-beta.1`, `@vitejs/devtools`,
`devframe`); тот же пакет в чистом проекте ставится за 4 с.

Диагностика и что помогает:

1. `--reporter ndjson` и посмотреть последние события: видно, на чём граф остановился.
2. Проверить гипотезу в чистом каталоге (`$env:TEMP\probe`, пустой `package.json`): если там
   ставится — виноват граф проекта, а не сеть/реестр.
3. Не крутить флаги бесконечно: `--config.auto-install-peers=false`,
   `--config.minimumReleaseAge=0`, `--lockfile-only`, `--fetch-timeout` — в нашем случае не
   помогли ни разу.
4. Обход: взять предыдущую мажорную/минорную линию пакета, которая резолвится
   (`@nuxt/devtools@^3.4.4`), и зафиксировать в отчёте, что новее — позже.

Отдельно про DSH-песочницу: стор pnpm часто лежит рядом с проектом (`.pnpm-store`), но у
глобального pnpm он может быть `D:\.pnpm-store`. Под `workspace-write` установка падает с
`[ERROR] unable to open database file` — это ограничение песочницы на SQLite-индекс стора,
и установку надо повторить с расширением доступа, а не искать ошибку в проекте.

## Чеклист «готово»

- [ ] `pnpm verify` — exit 0, вывод без новых `NUXT_B*`/`NUXT_E*`.
- [ ] `pnpm test` — exit 0 (смотреть полный вывод: unhandled rejection роняет прогон).
- [ ] `pnpm build` (или `generate`) — exit 0; версии в баннере совпадают с ожидаемыми.
- [ ] `pnpm dev` — `Ready in …` + рендер первой страницы; DevTools/фиксы на месте.
- [ ] `git diff` — только файлы задачи; дрейф зависимостей назван.
- [ ] Отчёт: что даёт релиз, что применимо к проекту, что осталось незакрытым (и почему),
      хеш и заголовок коммита.

## Откат

```bash
git revert --no-edit <sha> && pnpm install
```

Если апгрейд не собран/не проходит ворота — откат обязателен до отчёта; «оставил сломанным,
но закоммитил» недопустимо.
