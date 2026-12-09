// https://nuxt.com/docs/api/configuration/nuxt-config
import { API_IMAGE_HOST } from './shared/utils/apiImageHost'
import { isDirectApiBase } from './shared/api/directBase'
import { basicAuthorization } from './shared/utils/basicAuthorization'
import { readFeedPage } from './shared/utils/feedRoutes'

const isDev = process.env.NODE_ENV === 'development'

/** Без ключа модуль vue-yandex-maps падает в плагине (`createYmapsOptions`). */
const yandexMapsApikey = process.env.NUXT_PUBLIC_YANDEX_MAPS_APIKEY?.trim() ?? ''

/**
 * Номер счётчика Яндекс.Метрики — тот же, что был у прежнего сайта: история посещений домена
 * не рвётся. Пусто — счётчик не подключается: локальная разработка и стенд остаются вне
 * статистики. Значение задаёт окружение — прод в `.gitlab-ci.yml`.
 */
const yandexMetrikaId = process.env.NUXT_PUBLIC_YANDEX_METRIKA_ID?.trim() ?? ''

/**
 * Код вставки Метрики — в `head`, то есть работает до гидрации: просмотр точки входа не
 * теряется, пока грузится клиентский бандл. Просмотры внутренних переходов отправляет
 * `app/plugins/yandex-metrika.client.ts`: `init` считает только первую страницу.
 *
 * Набор опций — как на прежнем сайте (`clickmap`, `trackLinks`, `accurateTrackBounce`,
 * `webvisor`), чтобы данные Метрики остались сопоставимы с историей счётчика.
 */
function yandexMetrikaCode(counterId: string): string {
  return [
    '(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};',
    'm[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})',
    '(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");',
    `ym(${counterId}, "init", {clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true});`,
  ].join('\n')
}

/** Хост стенда: IPX тянет `/storage` только с этого домена и с Basic из рантайм-env. */
const apiImageHost = API_IMAGE_HOST

/**
 * Прямой режим данных: абсолютный `NUXT_PUBLIC_API_BASE` — признак статического хостинга.
 * Серверного ipx там нет (`/_ipx/...` отдал бы index.html), поэтому картинки идут с API как есть.
 */
const directApiBase = isDirectApiBase(process.env.NUXT_PUBLIC_API_BASE)

/**
 * Команды, которые кладут данные в статику. Проверяем именно их, потому что этот же
 * конфиг читают `nuxt prepare` (он идёт из `postinstall` при `pnpm install`) и `nuxt dev`:
 * на подготовке окружения источника данных ещё нет по определению, и падать там нельзя.
 */
const BUILD_COMMAND = ['build', 'generate']
const isBuildCommand = BUILD_COMMAND.some((command) => process.argv.includes(command))

/**
 * Источника данных нет — сборка уедет на стенд с моками и без единого запроса к Laravel.
 * Ошибка тихая: страницы отрендерятся, а прокси-ручки `/api/*` на статике отдадут index.html
 * с кодом 200. Поэтому конфигурацию проверяем до сборки, а не после деплоя.
 *
 * Требование включает `NUXT_REQUIRE_API_SOURCE` (его ставит job сборки), а не `CI`:
 * `postinstall` тоже читает этот конфиг, и проверка, завязанная на `CI`, роняет установку
 * зависимостей, а не сборку.
 */
if (!directApiBase && !process.env.NUXT_API_UPSTREAM?.trim() && isBuildCommand) {
  const message = [
    'Источник данных не задан: NUXT_PUBLIC_API_BASE пуст, а NUXT_API_UPSTREAM не определён.',
    'Прямой режим (статический стенд): NUXT_PUBLIC_API_BASE=https://<хост API>/api/v1',
    'Прокси-режим (нужен запущенный сервер Nitro): NUXT_API_UPSTREAM=https://<хост API>/api/v1 и NUXT_API_AUTH=<login:password>',
  ].join(' ')

  /** Локально моки допустимы (предупреждение), на стенде это всегда пустая витрина. */
  if (process.env.NUXT_REQUIRE_API_SOURCE) throw new Error(message)

  console.warn(`[nuxt.config] ${message}`)
}

/**
 * База API «на вид правильная»: абсолютный URL с версией пути. Без неё адрес вида
 * `https://host/api` отвечает 404, и данные снова подменяются моками молча.
 */
const API_PATH_PATTERN = /^https?:\/\/[^/]+\/api\/v\d+\/?$/i

/**
 * Проверка базы запросом: делает сборку громкой при опечатке в хосте или пути.
 * Корень базы (`/api/v1`) сам отдаёт 404, поэтому проверяем боевую ручку `/home`:
 * битая база не пройдёт, а рабочий хост со сменившимся `/home` — пройдёт.
 * Только там, где источник данных обязателен: сеть не должна ронять локальную сборку.
 */
async function assertApiBaseReachable(): Promise<void> {
  const base = process.env.NUXT_PUBLIC_API_BASE?.trim()
  if (!base) return

  if (!API_PATH_PATTERN.test(base)) {
    throw new Error(
      `NUXT_PUBLIC_API_BASE не похож на базу API: «${base}». Ожидается https://<хост>/api/v1`,
    )
  }

  const probe = `${base.replace(/\/+$/, '')}/home`

  let status: number

  try {
    status = (await fetch(probe, { headers: { Accept: 'application/json' } })).status
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)

    throw new Error(`NUXT_PUBLIC_API_BASE недоступен: «${probe}» (${reason})`, { cause: error })
  }

  if (status === 404) {
    throw new Error(`NUXT_PUBLIC_API_BASE отвечает 404: «${probe}». Проверьте хост и версию пути`)
  }
}

/** Максимум `per_page` ленты: тот же предел проверяет контракт ручки (`MAX_PER_PAGE`). */
const FEED_PER_PAGE = 50

/** Вкладки ленты: без `type` живой `/feed` отдаёт только новости и акции. */
const FEED_TYPES = ['news', 'action', 'smi'] as const

/**
 * Детальные страницы ленты для списка пререндера. Краулер статики обходит только ссылки
 * из серверного HTML, а на `/news` серверно рендерится первая страница вкладки «Новости»:
 * карточки СМИ и старые записи без явного списка в статику не попадают, и хостинг отдаёт
 * на их адреса `index.html` главной. Источник данных тот же, что у пререндера: публичная
 * база в прямом режиме (браузер), иначе upstream прокси.
 */
async function fetchFeedDetailRoutes(): Promise<string[]> {
  const base = (directApiBase ? process.env.NUXT_PUBLIC_API_BASE : process.env.NUXT_API_UPSTREAM)
    ?.trim()
    .replace(/\/+$/, '')

  if (!base) return []

  const headers: Record<string, string> = { Accept: 'application/json' }
  const authorization = basicAuthorization(process.env.NUXT_API_AUTH)
  if (authorization) headers.Authorization = authorization

  const routes = new Set<string>()

  for (const type of FEED_TYPES) {
    for (let page = 1, lastPage = 1; page <= lastPage; page++) {
      const query = new URLSearchParams({
        type,
        page: String(page),
        per_page: String(FEED_PER_PAGE),
      })
      const response = await fetch(`${base}/feed?${query.toString()}`, { headers })

      if (!response.ok) {
        throw new Error(
          `Список страниц ленты для пререндера: ${base}/feed (type=${type}, page=${page}) ответил ${response.status}`,
        )
      }

      const feedPage = readFeedPage(await response.json())
      for (const route of feedPage.paths) routes.add(route)

      lastPage = feedPage.lastPage
    }
  }

  return [...routes]
}

/**
 * Vite 8.4 перенёс `css.devSourcemap` в `dev.sourcemap.css` и предупреждает на сам факт
 * наличия старого ключа — даже когда значение `false`. `@nuxt/vite-builder` 4.7.1 пишет его
 * безусловно (`css: { devSourcemap: !!nuxt.options.sourcemap.client }` в конфигах client и
 * server), поэтому warning появляется на каждом `dev`/`build`. Плагин с `enforce: 'post'`
 * снимает ключ после конфигурационных хуков, перенося значение в новый адрес: поведение
 * (CSS-sourcemap в dev) сохраняется.
 *
 * Убрать, когда `@nuxt/vite-builder` перейдёт на `dev.sourcemap`.
 */
const viteDevSourcemapCompat = {
  name: 'nuxt:vite-dev-sourcemap-compat',
  enforce: 'post' as const,
  config(config: { css?: { devSourcemap?: boolean }; dev?: { sourcemap?: unknown } }) {
    const devSourcemap = config.css?.devSourcemap

    if (devSourcemap === undefined) return

    delete config.css?.devSourcemap

    if (config.dev?.sourcemap === undefined) {
      config.dev = { ...config.dev, sourcemap: { css: devSourcemap } }
    }
  },
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  /** Исходники приложения в `app/`. Каталог `server/` — в корне репозитория. */
  srcDir: 'app/',

  /** Вложенные composables не сканируются: unimport берёт только `*.ts` в корне каталога. */
  imports: {
    dirs: ['composables/api'],
  },

  css: ['~/assets/css/ui.css', '~/assets/styles/main.scss'],

  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/icon',
    '@pinia/nuxt',
    '@nuxt/image',
    ...(yandexMapsApikey ? (['vue-yandex-maps/nuxt'] as const) : []),
  ],

  ...(yandexMapsApikey
    ? {
        yandexMaps: {
          apikey: yandexMapsApikey,
          lang: 'ru_RU' as const,
        },
      }
    : {}),

  ui: {
    fonts: false,
    colorMode: false,
  },

  icon: {
    customCollections: [
      {
        prefix: 'local',
        dir: './app/assets/icons',
      },
    ],
    clientBundle: {
      scan: true,
      /** Соцсети layout API (`item.icon`) — scan не видит динамический `:name`. */
      icons: [
        'local:social-dzen',
        'local:social-globe',
        'local:social-max',
        'local:social-rutube',
        'local:social-telegram',
        'local:social-vk',
        /** Удобства схемы: иконки приходят из `schemeAmenityTypes`, а не из шаблона. */
        'local:toilet',
        'local:mother-child',
        'local:cloakroom',
        'local:atm',
        'local:entrance',
        'local:parking',
      ],
    },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'ru',
      },
      link: [
        /**
         * Фавиконка — знак логотипа (циферблат) из `app/assets/images/logo.svg`.
         * SVG берут актуальные браузеры, `.ico` — по привычному запросу `/favicon.ico`
         * и для старых, PNG — иконка домашнего экрана iOS.
         */
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: 'anonymous',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500&display=swap',
        },
      ],
      /**
       * Метрика в `head`: просмотр точки входа уходит сразу при разборе HTML.
       * Без номера счётчика блока нет вовсе — ни счётчика, ни `noscript`-пикселя.
       */
      ...(yandexMetrikaId
        ? {
            script: [{ innerHTML: yandexMetrikaCode(yandexMetrikaId) }],
            noscript: [
              {
                innerHTML: `<div><img src="https://mc.yandex.ru/watch/${yandexMetrikaId}" alt="" style="position:absolute; left:-9999px;" /></div>`,
              },
            ],
          }
        : {}),
    },
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },

  /**
   * DevTools ставится отдельно: с Nuxt 4.7 он не идёт в зависимостях Nuxt
   * (`pnpm add -D @nuxt/devtools`), а без пакета блок не действует.
   */
  devtools: {
    /** В production-сборке DevTools не подключаем — меньше шум и размер. */
    enabled: isDev,
    timeline: { enabled: isDev },
  },

  typescript: {
    strict: true,
    /** Проверка типов на `nuxt build` / `nuxt generate`, без замедления каждого сохранения в dev */
    typeCheck: 'build',
  },

  /**
   * Публичные ключи доступны на клиенте; секреты — только в корне `runtimeConfig` без `public`.
   * `apiUpstream` / `apiAuth` перекрываются `NUXT_API_UPSTREAM` и `NUXT_API_AUTH`.
   */
  runtimeConfig: {
    apiUpstream: '',
    apiAuth: '',
    /**
     * `headers` намеренно пустой: Basic для ipx приходит только из рантайма
     * (`NUXT_IPX_HTTP_FETCH_OPTIONS_HEADERS='{"Authorization":"Basic …"}'`), иначе секрет
     * вшивается в серверный бандл и ротация кредов требует пересборки. Вложенное имя
     * (`…_HEADERS_AUTHORIZATION`) не сработает: Nitro применяет env лишь к существующим ключам.
     */
    ipx: {
      http: {
        domains: [apiImageHost],
        fetchOptions: {
          headers: {},
        },
      },
    },
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? '',
      /** Номер счётчика Метрики, тот же, что в коде вставки (`yandexMetrikaId`); пусто — счётчика нет. */
      yandexMetrikaId,
      /**
       * Ключ виджета Афиши — публичный по документации (уходит в URL iframe), поэтому
       * дефолт из договора, а не секрет. Перекрывается `NUXT_PUBLIC_AFISHA_WIDGET_KEY`.
       */
      afishaWidgetKey: '845f4063-1686-4aa8-bdd9-2c3bac410835',
      /**
       * Площадка Афиши для виджета: «Кино Окко Щелковский». Нужна модальному расписанию
       * площадки («Смотреть все»): карточки фильмов приходят из своего API.
       */
      afishaWidgetPlaceId: '125570',
      /**
       * Город площадки (Москва) — `cityId` в параметрах виджета покупки. Проверено
       * публичным справочником городов Афиши, перекрывается `NUXT_PUBLIC_AFISHA_WIDGET_CITY_ID`.
       */
      afishaWidgetCityId: '2',
    },
  },

  image: {
    provider: directApiBase ? 'none' : 'ipx',
    domains: [apiImageHost],
    format: ['webp'],
  },

  features: {
    /** Логи Nuxt devtools в production не нужны */
    devLogs: isDev,
  },

  /** Workaround Vite 8: `#app-manifest` (nuxt#33606). Route rules на клиенте не нужны. */
  experimental: {
    appManifest: false,
  },

  vite: {
    plugins: [viteDevSourcemapCompat],
    css: {
      preprocessorOptions: {
        scss: {
          loadPaths: ['app/assets/styles'],
        },
      },
    },
    optimizeDeps: {
      exclude: ['#app-manifest'],
    },
    build: {
      target: 'esnext',
      cssMinify: true,
    },
  },

  nitro: {
    compressPublicAssets: true,
    hooks: {
      /**
       * Маршруты пререндера дополняем детальными страницами ленты до обхода ссылок:
       * в серверном HTML `/news` есть только первая страница вкладки «Новости», поэтому
       * карточки СМИ и старые записи краулер не находит и в статику они не попадают.
       */
      'prerender:routes': async (routes) => {
        for (const route of await fetchFeedDetailRoutes()) routes.add(route)
      },
    },
    prerender: {
      /**
       * Nuxt включает `failOnError: true` (в Nitro по умолчанию `false`), и тогда одна
       * неудачная страница рвёт всю генерацию: сотни маршрутов против лимита API 120 запросов
       * в минуту. Падать должен деплой при отсутствии источника данных, а не отдельная
       * страница — её состояние видно в отчёте пререндера.
       */
      failOnError: false,
    },
  },

  hooks: {
    /**
     * Проверяем адрес API запросом до рендера: сборка должна падать на опечатке в базе,
     * а не выпускать витрину с моками. Только там, где источник обязателен.
     */
    async 'build:before'() {
      if (!process.env.NUXT_REQUIRE_API_SOURCE || !directApiBase) return

      await assertApiBaseReachable()
    },
  },
})
